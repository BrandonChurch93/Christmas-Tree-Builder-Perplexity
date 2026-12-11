import { describe, expect, it } from 'vitest';
import type * as THREE from 'three';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { firstDesign, repairDesign, type Design } from '../src/app/design';
import { changeView } from '../src/app/view';
import { BLOCKOUT_STANDINS, createBlockout } from '../src/scenes/blockout';
import { changeBetween, changeLength, THEME_LEAD_S } from '../src/scenes/transitions';
import { themeDesign } from '../src/scenes/themes';
import { treeOf } from '../src/scenes/trees';
import { snowTwigs, SNOW_CAP_TRIANGLES } from '../src/world/tree/snow-standin';

const config = raw as unknown as Config;
const cat = config.catalogue;
const first = firstDesign(cat, config.defaults);
const white = themeDesign('white', cat, config.defaults, config.seed);
type Scene = ReturnType<typeof createBlockout>;
const turned = (b: Scene): THREE.Object3D => b.scene.children.find((o) => o.name === 'turned with the tree')!;
/** The snow the scene draws, wherever it hangs in it. */
const snows = (b: Scene): THREE.Object3D[] => {
  const found: THREE.Object3D[] = [];
  b.scene.traverse((o) => { if (o.userData.part === 'snow') found.push(o); });
  return found;
};
const tree = (b: Scene): THREE.Object3D => turned(b).children.find((o) => o.userData.part === 'tree')!;
const capsOf = (d: Pick<Design, 'species' | 'heightFt' | 'snow'>): number => snowTwigs(treeOf(d.species, d.heightFt, config.seed), d.snow).length;
const meshesIn = (b: Scene): number => {
  let n = 0;
  b.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) n += 1; });
  return n;
};
const shade = (o: THREE.Object3D): number => ((o.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).color.r;
const withSnow = (d: Design, snow: string): Design => repairDesign({ ...d, snow }, cat, config.defaults);

describe('the blockout and the snow on the tree', () => {
  it('names the snow among its stand-ins and lays none on a design that carries none', () => {
    expect(BLOCKOUT_STANDINS).toContain('snow');
    expect(first.snow).toBe('none');
    const b = createBlockout(config, first);
    expect(snows(b)).toHaveLength(0);
    expect(b.counts.snow).toBe(0);
    b.dispose();
  });

  it('lays the snow a design carries on the tree that stands, under what turns with it', () => {
    expect(white.snow).toBe('heavy');
    const b = createBlockout(config, white);
    const drawn = snows(b);
    expect(drawn).toHaveLength(1);
    expect(drawn[0]!.parent).toBe(turned(b));
    expect(drawn[0]!.userData).toMatchObject({ standIn: true, part: 'snow', snow: 'heavy', species: white.species, heightFt: white.heightFt });
    expect(b.counts.snow).toBe(capsOf(white));
    expect(b.counts.snow).toBeGreaterThan(0);
    expect(meshesIn(b)).toBe(b.counts.meshes);
    // The caps are counted among the triangles drawn.
    const bare = createBlockout(config, withSnow(white, 'none'));
    expect(b.counts.triangles - bare.counts.triangles).toBe(capsOf(white) * SNOW_CAP_TRIANGLES);
    expect(b.counts.meshes - bare.counts.meshes).toBe(1);
    expect(b.counts.triangles).toBeLessThan(config.levels.low.maxTriangles);
    bare.dispose();
    b.dispose();
  });

  it('lays the snow anew on a change of level alone and leaves the tree and what hangs on it as they are', () => {
    const b = createBlockout(config, white);
    const treeBefore = tree(b);
    const hungBefore = turned(b).children.filter((o) => o.userData.part !== 'snow');
    const heavy = snows(b)[0]!;
    b.setDesign(withSnow(white, 'light'));
    const light = snows(b);
    expect(light).toHaveLength(1);
    expect(light[0]).not.toBe(heavy);
    expect(light[0]!.userData.snow).toBe('light');
    expect(b.counts.snow).toBe(capsOf({ ...white, snow: 'light' }));
    expect(b.counts.snow).toBeLessThan(capsOf(white));
    expect(tree(b)).toBe(treeBefore);
    expect(turned(b).children.filter((o) => o.userData.part !== 'snow')).toEqual(hungBefore);
    b.setDesign(withSnow(white, 'none'));
    expect(snows(b)).toHaveLength(0);
    expect(b.counts.snow).toBe(0);
    expect(tree(b)).toBe(treeBefore);
    expect(meshesIn(b)).toBe(b.counts.meshes);
    // The same level on another tree is another snow: it lies on that tree's twigs.
    b.setDesign(withSnow(white, 'heavy'));
    const onSpruce = snows(b)[0]!;
    b.setDesign(repairDesign({ ...white, heightFt: 6, ornaments: [] }, cat, config.defaults));
    expect(snows(b)).toHaveLength(1);
    expect(snows(b)[0]).not.toBe(onSpruce);
    expect(snows(b)[0]!.userData.heightFt).toBe(6);
    expect(b.counts.snow).toBe(capsOf({ ...white, heightFt: 6 }));
    b.dispose();
  });

  it('brings the snow on with its tree when a change is played, never on the old tree', () => {
    // Another species and another snow level, asked for as one edit: the tree turns once and swaps as it faces away.
    const snowy = repairDesign({ ...first, species: 'spruce', snow: 'heavy' }, cat, config.defaults);
    const change = changeBetween(first, snowy, 'edit', cat);
    expect(change.kind).toBe('tree');
    const length = changeLength(change, false);
    expect(length).toBeGreaterThan(0);
    const b = createBlockout(config, first);
    b.play(snowy, 'edit', 2);
    let bareFrames = 0;
    let snowFrames = 0;
    for (let k = 0; k <= 40; k += 1) {
      b.setTime(2 + (length * k) / 40);
      const standing = b.moment.tree;
      // The snow drawn is the snow of the design whose tree stands, on that tree.
      expect(b.counts.snow, `step ${k}`).toBe(capsOf(standing));
      expect(snows(b)).toHaveLength(standing.snow === 'none' ? 0 : 1);
      if (standing.snow !== 'none') {
        expect(snows(b)[0]!.userData).toMatchObject({ snow: 'heavy', species: 'spruce', heightFt: snowy.heightFt });
        expect(b.counts.species).toBe('spruce');
        snowFrames += 1;
      } else {
        expect(b.counts.species).toBe(first.species);
        bareFrames += 1;
      }
      expect(meshesIn(b)).toBe(b.counts.meshes);
    }
    expect(bareFrames).toBeGreaterThan(5);
    expect(snowFrames).toBeGreaterThan(5);
    // Any frame alone draws the same: back to a time before the swap, the old tree stands bare again.
    b.setTime(2 + length * 0.1);
    expect(snows(b)).toHaveLength(0);
    expect(b.counts.snow).toBe(0);
    b.setTime(2 + length);
    expect(b.counts.snow).toBe(capsOf(snowy));
    b.dispose();
  });

  it('shows a theme with its snow from the moment its tree stands', () => {
    // The same room: a theme swaps the tree at its first moment, and a time before the change counts as that moment.
    const here = changeBetween(first, white, 'theme', cat);
    expect(here).toMatchObject({ kind: 'theme', tree: true, room: false });
    const length = changeLength(here, false);
    const b = createBlockout(config, first);
    expect(b.counts.snow).toBe(0);
    b.play(white, 'theme', 2);
    for (const t of [1.9, 2, 2 + length / 2, 2 + length, 9]) {
      b.setTime(t);
      expect(b.moment.tree.snow, `at ${t}`).toBe('heavy');
      expect(b.counts.snow, `at ${t}`).toBe(capsOf(white));
      expect(b.counts.species, `at ${t}`).toBe(white.species);
      expect(snows(b)).toHaveLength(1);
      expect(meshesIn(b)).toBe(b.counts.meshes);
    }
    b.dispose();
    // Another room as well: the tree and its snow come on at the darkest of the dip, and the old tree stands bare till then.
    const away = repairDesign({ ...white, room: 'cabin' }, cat, config.defaults);
    const there = changeBetween(first, away, 'theme', cat);
    expect(there).toMatchObject({ kind: 'theme', tree: true, room: true });
    const c = createBlockout(config, first);
    c.play(away, 'theme', 2);
    for (const t of [2, 2 + THEME_LEAD_S * 0.5, 2 + THEME_LEAD_S * 0.99]) {
      c.setTime(t);
      expect(c.moment.tree.snow, `at ${t}`).toBe('none');
      expect(c.counts.snow, `at ${t}`).toBe(0);
      expect(snows(c)).toHaveLength(0);
      expect(c.counts.species).toBe(first.species);
    }
    // (A hair after the lead: 2.15 less 2 is a hair under 0.15 in a computer's arithmetic.)
    for (const t of [2 + THEME_LEAD_S * 1.01, 2 + THEME_LEAD_S * 1.5, 2 + changeLength(there, false)]) {
      c.setTime(t);
      expect(c.counts.snow, `at ${t}`).toBe(capsOf(away));
      expect(snows(c)[0]!.userData).toMatchObject({ snow: 'heavy', species: 'spruce' });
      expect(meshesIn(c)).toBe(c.counts.meshes);
    }
    // In any order of time: back before the swap the old tree stands bare again.
    c.setTime(2 + THEME_LEAD_S * 0.5);
    expect(snows(c)).toHaveLength(0);
    c.dispose();
  });

  it('draws the snow darker when the lights go out', () => {
    const b = createBlockout(config, white);
    const lampsOn = shade(snows(b)[0]!);
    b.setView(changeView(b.view, { lightsOut: true }, cat));
    const lampsOut = shade(snows(b)[0]!);
    expect(lampsOut).toBeLessThan(lampsOn);
    expect(lampsOut).toBeGreaterThan(0);
    b.dispose();
  });
});
