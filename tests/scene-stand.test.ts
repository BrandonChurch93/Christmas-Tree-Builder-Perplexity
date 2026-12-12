// The tree's stand in the scene (the lead's row 42, src/scenes/stand.ts): where the scene draws no base it draws the
// look's stand, with the Fraser fir's look switch on only. With the switch off it draws a plain stand-in stand there
// (src/scenes/bareStand.ts, the lead's ruling of 11:32 PM MT), so a bare tree never ends in a bare trunk on the floor.
import { afterAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { createBlockout, type BlockoutScene } from '../src/scenes/blockout';
import { ORNAMENT_GAP } from '../src/scenes/placing';
import { ask, settledOn } from '../src/scenes/playing';
import { changeLength } from '../src/scenes/transitions';
import { firstView, themeDesign } from '../src/scenes/themes';
import { BARE_STAND_COLOUR, BARE_STAND_SIDES, bareStandShown, buildBareStand } from '../src/scenes/bareStand';
import { standShown } from '../src/scenes/stand';
import { treeOf } from '../src/scenes/trees';
import { ORNAMENT_SHAPES, ORNAMENT_WIDTH, ornamentSpace } from '../src/world/ornaments/standin';
import { standShape } from '../src/world/tree/stand';
import { baseHeightAt, baseProfile, baseSwept, STAND } from '../src/world/trim/standin';

const config = raw as unknown as Config;
const cat = config.catalogue;
const first = firstView(cat, config.defaults, config.seed);
const turned = (b: BlockoutScene): THREE.Object3D => b.scene.children.find((o) => o.name === 'turned with the tree')!;
const stands = (b: BlockoutScene): THREE.Object3D[] => {
  const out: THREE.Object3D[] = [];
  b.scene.traverse((o) => { if (o.userData.part === 'stand') out.push(o); });
  return out;
};
// A theme on another tree: the change passes through a bare tree, so through moments with no base.
const theme = themeDesign('scandi', cat, config.defaults, config.seed);
/** How long the change from the first view to the theme plays, in seconds. */
const length = (): number => changeLength(ask(settledOn(first), theme, 'theme', 5, cat).change, false);
const bases = (b: BlockoutScene): THREE.Object3D[] => b.scene.children.filter((o) => o.userData.part === 'base');

afterAll(() => setLook('fraser', false));

describe('the tree stand of a bare tree', () => {
  it('is asked for only where no base is drawn and the fir switch is on', () => {
    setLook('fraser', false);
    expect([standShown(null), standShown({ base: 'Velvet Skirt' })]).toEqual([false, false]);
    // With the switch off the plain stand is asked for in its place, and never both.
    expect([bareStandShown(null), bareStandShown({ base: 'Velvet Skirt' })]).toEqual([true, false]);
    setLook('fraser', true);
    expect([standShown(null), standShown({ base: 'Velvet Skirt' })]).toEqual([true, false]);
    expect([bareStandShown(null), bareStandShown({ base: 'Velvet Skirt' })]).toEqual([false, false]);
    setLook('fraser', false);
  });

  it('with the switch off the look stand is never drawn: a plain stand-in stand of the kept size stands there exactly while no base is drawn', () => {
    setLook('fraser', false);
    const b = createBlockout(config, first);
    expect([stands(b).length, bases(b).length]).toEqual([0, 1]);
    b.play(theme, 'theme', 5);
    let bare = 0;
    let based = 0;
    for (let i = 0; i <= 40; i += 1) {
      b.setTime(5 + (length() * i) / 40);
      const found = stands(b);
      const where = String(i);
      expect(found.length, where).toBe(b.moment.base === null ? 1 : 0);
      expect(bases(b).length, where).toBe(b.moment.base === null ? 0 : 1);
      if (b.moment.base !== null) {
        based += 1;
        continue;
      }
      bare += 1;
      const stand = found[0]!;
      // A stand-in, flagged as one, the scene's own child at the tree's place: the tree turns, the stand does not.
      expect(stand.userData, where).toEqual({ standIn: true, part: 'stand' });
      expect(stand.parent, where).toBe(b.scene);
      expect([stand.position.x, stand.position.y, stand.position.z, stand.rotation.y], where).toEqual([0, 0, 0, 0]);
      expect(turned(b).children.includes(stand), where).toBe(false);
      const mesh = stand.children[0] as THREE.Mesh;
      expect(mesh.name, where).toBe('tree stand (stand-in)');
      expect(mesh.userData.standIn, where).toBe(true);
      // Unlit, as every stand-in: no look paint.
      expect((mesh.material as THREE.MeshBasicMaterial).isMeshBasicMaterial, where).toBe(true);
      // A drum of STAND's size with its foot on the floor, to a thousandth of a millimetre (the shape's own rounding).
      const box = new THREE.Box3().setFromObject(stand);
      expect(box.min.y, where).toBeCloseTo(0, 6);
      expect(box.max.y, where).toBeCloseTo(STAND.height, 6);
      expect(box.max.x, where).toBeCloseTo(STAND.radius, 6);
      expect(box.min.x, where).toBeCloseTo(-STAND.radius, 6);
      expect(box.max.z, where).toBeCloseTo(STAND.radius, 6);
    }
    // The change does pass through a tree with no base and through one with a base, so the lines above say something.
    expect([bare > 0, based > 0]).toEqual([true, true]);
    b.dispose();
  });

  it('builds the plain stand as one drum: its sides, its triangles, its colour and its level', () => {
    const stand = buildBareStand();
    const mesh = stand.group.children[0] as THREE.Mesh;
    // A drum of n sides: n quads round it (2n triangles) and a fan of n triangles on each end.
    expect(stand.triangles).toBe(4 * BARE_STAND_SIDES);
    expect(mesh.geometry.getAttribute('position').count).toBe(3 * 4 * BARE_STAND_SIDES);
    expect([stand.meshes, stand.reach, stand.height]).toEqual([1, STAND.radius, STAND.height]);
    // Every point of it is within the radius of the trunk line.
    const at = mesh.geometry.getAttribute('position');
    let far = 0;
    for (let i = 0; i < at.count; i += 1) far = Math.max(far, Math.hypot(at.getX(i), at.getZ(i)));
    expect(far).toBeCloseTo(STAND.radius, 6);
    // Its colour is the draft's stand colour under the stand-in shade, never brighter than that colour.
    const tint = new THREE.Color(BARE_STAND_COLOUR);
    const c = mesh.geometry.getAttribute('color');
    for (let i = 0; i < c.count; i += 1) {
      const shade = c.getX(i) / tint.r;
      expect(shade).toBeGreaterThanOrEqual(0.4 - 1e-6);
      expect(shade).toBeLessThanOrEqual(1 + 1e-6);
      expect(c.getY(i) / tint.g).toBeCloseTo(shade, 5);
      expect(c.getZ(i) / tint.b).toBeCloseTo(shade, 5);
    }
    // The level it is drawn at is held between dark and its own colour.
    const material = mesh.material as THREE.MeshBasicMaterial;
    stand.setLevel(0.5);
    expect(material.color.r).toBe(0.5);
    stand.setLevel(3);
    expect(material.color.r).toBe(1);
    stand.setLevel(-1);
    expect(material.color.r).toBe(0);
    stand.dispose();
  });

  it('keeps the plain stand inside every base of the catalogue, so what is clear of a base is clear of it', () => {
    // The ornaments on a bare tree are a design's, placed clear of that design's base. The plain stand is a drum
    // about the trunk line; if its rim (STAND.radius out, STAND.height up) lies inside the base, the whole drum does,
    // and anything a gap away from the base is at least that gap away from the drum.
    let checked = 0;
    for (const species of cat.species) {
      for (const heightFt of cat.heightsFt) {
        const tree = treeOf(species.id, heightFt, config.seed);
        for (const base of cat.bases) {
          const p = baseProfile(base, tree);
          expect(baseHeightAt(p, STAND.radius), `${species.id} ${heightFt} ${base}`).toBeGreaterThanOrEqual(STAND.height);
          checked += 1;
        }
      }
    }
    expect(checked).toBe(cat.species.length * cat.heightsFt.length * cat.bases.length);
    expect(cat.bases.length).toBeGreaterThan(0);
  });

  it('with the switch on stands under the tree exactly while no base is drawn, on the floor and not on the turning tree', () => {
    setLook('fraser', true);
    const b = createBlockout(config, first);
    // The first view carries its base: no stand.
    expect(b.moment.base).not.toBeNull();
    expect([stands(b).length, bases(b).length]).toEqual([0, 1]);
    b.play(theme, 'theme', 5);
    let bare = 0;
    let based = 0;
    for (const share of [0, 0.9, 0.1, 0.55, 0.3, 0.7, 0.45, 0.2, 0.6, 0.8, 1.2]) {
      b.setTime(5 + length() * share);
      const m = b.moment;
      const found = stands(b);
      const where = `at ${share}`;
      expect(found.length, where).toBe(m.base === null ? 1 : 0);
      expect(bases(b).length, where).toBe(m.base === null ? 0 : 1);
      if (m.base !== null) {
        based += 1;
        continue;
      }
      bare += 1;
      const stand = found[0]!;
      // It is the scene's own child at the tree's place: the tree turns, the stand does not.
      expect(stand.parent, where).toBe(b.scene);
      expect([stand.position.x, stand.position.y, stand.position.z, stand.rotation.y], where).toEqual([0, 0, 0, 0]);
      expect(turned(b).children.includes(stand), where).toBe(false);
      // It is the look's stand about the trunk of the tree that stands, feet on the floor.
      const mesh = stand.children[0] as THREE.Mesh;
      expect(mesh.name, where).toBe('tree stand');
      const tree = treeOf(m.tree.species, m.tree.heightFt, config.seed);
      const shape = standShape(tree.limbs[6]!);
      mesh.geometry.computeBoundingBox();
      const box = mesh.geometry.boundingBox!;
      expect(mesh.geometry.getAttribute('position').count / 3, where).toBe(shape.triangles);
      // On the floor to within a thousandth of a millimetre (the shape's own rounding), not under it.
      expect(box.min.y, where).toBeGreaterThan(-1e-6);
      expect(box.min.y, where).toBeLessThan(0.005);
      expect(box.max.y, where).toBeLessThanOrEqual(shape.height + 1e-9);
      expect(Math.max(box.max.x, -box.min.x, box.max.z, -box.min.z), where).toBeLessThanOrEqual(shape.reach + 1e-9);
      shape.geometry.dispose();
      // The scene has no lamps: the paint is drawn at its own colour times a level from 0 to 1, never brighter than the paint.
      const material = mesh.material as THREE.MeshStandardMaterial;
      const paint = lookSettings.stand.reflect;
      const level = material.emissive.g / material.color.g;
      expect(level, where).toBeGreaterThan(0);
      expect(level, where).toBeLessThanOrEqual(1);
      expect(material.color.r, where).toBeCloseTo(paint[0], 9);
      expect(material.emissive.r, where).toBeCloseTo(paint[0] * level, 9);
      expect(material.emissive.b, where).toBeCloseTo(paint[2] * level, 9);
    }
    expect([bare > 0, based > 0]).toEqual([true, true]);
    b.dispose();
    setLook('fraser', false);
  });

  it('is counted in what the scene says it draws', () => {
    setLook('fraser', true);
    const b = createBlockout(config, first);
    b.play(theme, 'theme', 5);
    let seen = false;
    for (let i = 0; i <= 40 && !seen; i += 1) {
      b.setTime(5 + (length() * i) / 40);
      const found = stands(b);
      if (found.length === 0) continue;
      seen = true;
      let meshes = 0;
      let triangles = 0;
      b.scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        meshes += 1;
        if (mesh.name === 'tree stand') triangles = mesh.geometry.getAttribute('position').count / 3;
      });
      expect(b.counts.meshes).toBe(meshes);
      expect(triangles).toBeGreaterThan(0);
      // With the switch off the plain stand takes its place: the count changes by the one's triangles less the other's.
      const withStand = b.counts.triangles;
      setLook('fraser', false);
      b.setTime(5 + (length() * i) / 40);
      expect(stands(b).length).toBe(1);
      expect(withStand - b.counts.triangles).toBe(triangles - 4 * BARE_STAND_SIDES);
      let meshesOff = 0;
      b.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshesOff += 1; });
      expect(b.counts.meshes).toBe(meshesOff);
    }
    expect(seen).toBe(true);
    b.dispose();
    setLook('fraser', false);
  });

  it('is clear of every ornament the placing rule lets hang, whatever base the design carries, at every turn of the tree', () => {
    // The ornaments drawn on a bare tree are a design's, and a design always carries a base: its places were closed
    // by that base (onTrim). So the stand needs no word in the placing rule if every place that would come near the
    // stand is one that every base of the catalogue closes. The stand is taken as it is drawn: points all over its
    // triangles, each by its distance from the trunk line and its height, since the tree turns over it.
    setLook('fraser', true);
    let closed = 0;
    for (const species of cat.species) {
      for (const heightFt of cat.heightsFt) {
        // A seed of its own: the tree is grown here with the switch on, not taken from one grown with it off.
        const tree = treeOf(species.id, heightFt, config.seed + 1);
        const shape = standShape(tree.limbs[6]!);
        const at = shape.geometry.getAttribute('position');
        const points: [number, number][] = [];
        const seen = new Set<string>();
        for (let t = 0; t < at.count; t += 3) {
          for (let a = 0; a <= 4; a += 1) {
            for (let b = 0; a + b <= 4; b += 1) {
              const c = 4 - a - b;
              const x = (at.getX(t) * a + at.getX(t + 1) * b + at.getX(t + 2) * c) / 4;
              const y = (at.getY(t) * a + at.getY(t + 1) * b + at.getY(t + 2) * c) / 4;
              const z = (at.getZ(t) * a + at.getZ(t + 1) * b + at.getZ(t + 2) * c) / 4;
              const out = Math.hypot(x, z);
              // Kept to the millimetre: far finer than the gap asked.
              const key = `${Math.round(out * 1000)}|${Math.round(y * 1000)}`;
              if (!seen.has(key)) {
                seen.add(key);
                points.push([out, y]);
              }
            }
          }
        }
        shape.geometry.dispose();
        const profiles = cat.bases.map((base) => baseProfile(base, tree));
        for (let hang = 0; hang < tree.hangCount; hang += 1) {
          for (const family of Object.keys(ORNAMENT_SHAPES)) {
            for (const size of Object.keys(ORNAMENT_WIDTH)) {
              const room = ornamentSpace(tree, { at: hang, family, size });
              const ring = Math.hypot(room.x, room.z);
              let near = false;
              for (const [out, y] of points) {
                const across = Math.max(0, Math.abs(out - ring) - room.radius);
                const up = y < room.bottom ? room.bottom - y : y > room.top ? y - room.top : 0;
                if (Math.hypot(across, up) < ORNAMENT_GAP) {
                  near = true;
                  break;
                }
              }
              if (!near) continue;
              closed += 1;
              for (const p of profiles) expect(baseSwept(p, room, ORNAMENT_GAP), `${species.id} ${heightFt} ft, hang point ${hang}, ${family} ${size}`).toBe(true);
            }
          }
        }
      }
    }
    // Some places would be in the stand were there no base, so the lines above say something.
    expect(closed).toBeGreaterThan(0);
    setLook('fraser', false);
  }, 60000);
});
