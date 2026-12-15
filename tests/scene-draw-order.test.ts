// The lead's decisions (375) and (386) of Dec 14: classic, another theme and classic again is classic to the byte.
// The scene hands the renderer the same things both times; what differed was the order its solid things were drawn
// in. The library draws them in the order of their materials' numbers, a number is given when a material is made,
// and the ornaments keep their material from one list to the next (row 127) while the tree, the bulbs and the room
// are made anew: on a page just opened the balls were drawn after the tree, after another theme before it, and where
// a ball passes through a shoot the later one takes the samples of the seam (MEASURED by the lead: 2 pixels of
// 2,073,600). The scene says the order of its parts itself (orderPart, DRAW_ORDER), and in a tie the library leaves
// to the meshes' numbers it says the place too (solidSort, seeThroughSort). Held in Node on the real blockout, with
// the stand-ins and with every real unit on; nothing is drawn. The library's two sorts are written out here as it
// has them (node_modules/three/src/renderers/webgl/WebGLRenderLists.js), so the order held is the order drawn.
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { Design } from '../src/app/design';
import { loadConfig } from '../src/core/config';

const config = loadConfig();
const cat = config.catalogue;
const hash = (a: ArrayLike<number> | null | undefined): string => (a ? createHash('sha1').update(Buffer.from(new Float64Array(Array.from(a)).buffer)).digest('hex').slice(0, 12) : '-');

/** What a value of a material says, without the numbers the library gives things as they are made. */
function said(v: unknown): unknown {
  if (v === null || v === undefined || typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') return v;
  if (ArrayBuffer.isView(v)) return hash(v as unknown as ArrayLike<number>);
  if (Array.isArray(v)) return v.map(said);
  const o = v as { isColor?: boolean; isTexture?: boolean; elements?: number[]; x?: number; y?: number; z?: number; w?: number; r?: number; g?: number; b?: number; image?: { width?: number; height?: number; data?: ArrayLike<number> } };
  if (o.isColor) return [o.r, o.g, o.b];
  if (o.elements) return hash(o.elements);
  if (o.isTexture) return `picture ${o.image?.width} by ${o.image?.height} ${hash(o.image?.data)}`;
  if (typeof o.x === 'number') return [o.x, o.y, o.z, o.w];
  return 'a thing';
}

/** One mesh as the renderer lists it: the library's own fields, and what the mesh holds. */
interface Drawn { path: string; part: string; id: number; object: THREE.Object3D; material: { id: number }; materialVariant: number; solid: boolean; groupOrder: number; renderOrder: number; z: number; origin: string; held: string }
type Sort = (a: Drawn, b: Drawn) => number;
// The library's two sorts, as three 0.187 has them.
const painterSortStable: Sort = (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.material.id - b.material.id || a.materialVariant - b.materialVariant || a.z - b.z || a.id - b.id;
const reversePainterSortStable: Sort = (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || b.z - a.z || a.id - b.id;

/** Every mesh the scene hands the renderer, with the depth the library sorts it by under the scene's lens. */
function drawn(root: THREE.Object3D, camera: THREE.Camera, partOf: (o: THREE.Object3D) => string): Drawn[] {
  root.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  const screen = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse);
  const rows: Drawn[] = [];
  // A mesh is named by the way down to it. Where a part stands among the scene's parts is left out of its name: a
  // part built anew is put last among them, and neither sort asks where a mesh stands in the scene.
  const walk = (o: THREE.Object3D, path: string, group: number): void => {
    const here = `${path}/${o.name || o.type}`;
    const g = (o as THREE.Group).isGroup ? o.renderOrder : group;
    // The part is the scene's own word for it (its place for a tie), not a builder's name for its mesh.
    const of = partOf(o);
    const m = o as THREE.InstancedMesh;
    if (m.isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine) {
      const materials = Array.isArray(m.material) ? m.material : [m.material];
      const geo = m.geometry;
      const at = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      const held = {
        visible: o.visible, world: hash(o.matrixWorld.elements), index: geo.index ? hash(geo.index.array as ArrayLike<number>) : null,
        attributes: Object.entries(geo.attributes).map(([k, a]) => [k, (a as THREE.BufferAttribute).count, hash((a as THREE.BufferAttribute).array as ArrayLike<number>)]),
        range: [geo.drawRange.start, geo.drawRange.count], count: m.isInstancedMesh ? m.count : null,
        places: m.isInstancedMesh ? hash(m.instanceMatrix.array as ArrayLike<number>) : null, colours: m.isInstancedMesh && m.instanceColor ? hash(m.instanceColor.array as ArrayLike<number>) : null,
        materials: materials.map((q) => [q.type, q.name, q.transparent, q.depthWrite, q.depthTest, q.blending, q.side, q.opacity, said((q as THREE.MeshBasicMaterial).color), Object.entries((q as THREE.ShaderMaterial).uniforms ?? {}).map(([k, u]) => [k, said((u as { value: unknown }).value)])]),
      };
      rows.push({ path: here, part: of, id: o.id, object: o, material: materials[0]!, materialVariant: 0, solid: materials.every((q) => !q.transparent), groupOrder: g, renderOrder: o.renderOrder, z: at.clone().applyMatrix4(screen).z, origin: `${at.x},${at.y},${at.z}`, held: JSON.stringify(held) });
    }
    o.children.forEach((c, i) => walk(c, o === root || o.name === 'turned with the tree' ? here : `${here}[${i}]`, g));
  };
  walk(root, '', 0);
  expect(new Set(rows.map((r) => r.path)).size).toBe(rows.length);
  return rows.sort((a, b) => (a.path < b.path ? -1 : 1));
}
/** All a mesh holds and the orders said for it, without the numbers the library gave as things were made. */
const without = (rows: readonly Drawn[]): unknown[] => rows.map((r) => ({ path: r.path, part: r.part, solid: r.solid, groupOrder: r.groupOrder, renderOrder: r.renderOrder, z: r.z, held: r.held }));
/** Each mesh's own order as its builder gave it, the scene's step taken off: the order as it was before the scene said its own. */
const plain = (rows: readonly Drawn[]): Drawn[] => rows.map((r) => ({ ...r, renderOrder: Math.floor(r.renderOrder) }));

/** The scene's files loaded anew, the library with them, under the stand-ins or under every real unit: a page just opened has made no material yet. */
async function page(real: boolean) {
  vi.resetModules();
  const look = await import('../src/core/lookSettings');
  for (const p of ['fraser', 'room', 'lights'] as const) look.setLook(p, real);
  const balls = await import('../src/world/ornaments/ornamentSettings');
  const trim = await import('../src/world/trim/trimSettings');
  balls.setOrnamentLook(real);
  trim.setTrimLook(real);
  const blockout = await import('../src/scenes/blockout');
  const themes = await import('../src/scenes/themes');
  const theme = (id: string): Design => themes.themeDesign(id, cat, config.defaults, config.seed);
  const scene = blockout.createBlockout(config, themes.firstView(cat, config.defaults, config.seed));
  scene.setWindow({ width: 1920, height: 1080 });
  const partOf = (o: THREE.Object3D): string => blockout.DRAW_ORDER[blockout.drawTie(o) - 1] ?? '';
  const rows = (): Drawn[] => drawn(scene.scene, scene.camera, partOf);
  /** The two lists as the renderer draws them: by the scene's sorts, or by the library's own. */
  const lists = (r: readonly Drawn[], own = true): { solid: string[]; seeThrough: string[] } => ({
    solid: r.filter((x) => x.solid).sort(own ? (blockout.solidSort as unknown as Sort) : painterSortStable).map((x) => x.path),
    seeThrough: r.filter((x) => !x.solid).sort(own ? (blockout.seeThroughSort as unknown as Sort) : reversePainterSortStable).map((x) => x.path),
  });
  const words = (on: boolean): void => {
    for (const p of ['fraser', 'room', 'lights'] as const) look.setLook(p, on);
    balls.setOrnamentLook(on);
    trim.setTrimLook(on);
  };
  return { blockout, scene, theme, rows, lists, words };
}
const idOf = (x: unknown): string => (typeof x === 'string' ? x : Array.isArray(x) ? String(x[0]) : String((x as { id: string }).id));

/** The doors between two pictures: what a visitor of release A and the film's own list do. Each is gone through and back. */
function doors(classic: Design): [string, (Partial<Design> | { level: string } | { lightsOut: boolean } | { words: boolean })[]][] {
  const others = <T,>(list: readonly T[], now: T): T[] => list.filter((v) => v !== now);
  const out: [string, (Partial<Design> | { level: string } | { lightsOut: boolean } | { words: boolean })[]][] = [];
  const levels = ['low', 'medium', 'high'] as const;
  for (const level of levels) out.push([`the quality ${level}`, [{ level }]]);
  out.push(['the quality through every level', levels.map((level) => ({ level }))]);
  for (const lights of others([800, 400, 50, 0], classic.lights)) out.push([`${lights} bulbs`, [{ lights }]]);
  for (const c of others(cat.lightColours.map(idOf), classic.lightColour)) out.push([`the lights ${c}`, [{ lightColour: c }]]);
  for (const m of others(cat.lightMotions.map(idOf), classic.motion)) out.push([`the lights' motion ${m}`, [{ motion: m }]]);
  for (const b of others(cat.bulbs.map(idOf), classic.bulb)) out.push([`the bulb ${b}`, [{ bulb: b }]]);
  for (const lamps of others([0, 50, 100], classic.lamps)) out.push([`the room's light at ${lamps}`, [{ lamps }]]);
  out.push(['the room\'s first switch', [{ switches: [!classic.switches[0], classic.switches[1]] }]], ['the room\'s second switch', [{ switches: [classic.switches[0], !classic.switches[1]] }]]);
  out.push(['lights out', [{ lightsOut: true }]]);
  for (const h of others(cat.heightsFt, classic.heightFt)) out.push([`${h} ft`, [{ heightFt: h }]]);
  for (const s of others(cat.species.map(idOf), classic.species)) out.push([`the species ${s}`, [{ species: s }]]);
  for (const r of others(cat.rooms.map(idOf), classic.room)) out.push([`the room ${r}`, [{ room: r }]]);
  for (const g of others([...cat.garlands.map(idOf), null], classic.garland)) out.push([`the garland ${g}`, [{ garland: g }]]);
  for (const t of others(cat.toppers.map(idOf), classic.topper).slice(0, 2)) out.push([`the topper ${t}`, [{ topper: t }]]);
  for (const t of others(cat.topperSizes.map(idOf), classic.topperSize)) out.push([`the topper ${t}`, [{ topperSize: t }]]);
  for (const b of others(cat.bases.map(idOf), classic.base).slice(0, 2)) out.push([`the base ${b}`, [{ base: b }]]);
  out.push(['a ball taken off', [{ ornaments: classic.ornaments.slice(1) }]], ['no ball at all', [{ ornaments: [] }]], ['a ball more', [{ ornaments: classic.ornaments.slice(0, -1) }, { ornaments: classic.ornaments.slice(0, -2) }]]);
  return out;
}

describe('the order the scene draws its things in (decisions (375) and (386))', () => {
  for (const real of [false, true]) {
    const name = real ? 'every real unit on' : 'the stand-ins';

    it(`${name}: classic, another theme and classic again is classic on a page just opened, the order with it`, async () => {
      const { scene, theme, rows, lists, blockout } = await page(real);
      scene.setDesign(theme('classic'));
      const fresh = rows();
      expect(fresh.length).toBeGreaterThan(20);
      // A page just opened is drawn in the order the library gave by itself: no picture of such a page moves.
      expect(lists(fresh)).toEqual(lists(plain(fresh), false));
      for (const other of cat.themes.map(idOf).filter((id) => id !== 'classic')) {
        scene.setDesign(theme(other));
        expect(without(rows()), other).not.toEqual(without(fresh));
        scene.setDesign(theme('classic'));
        const again = rows();
        // All the scene hands over is the same: every mesh, its shapes, its places and colours, its material's values, its said order.
        expect(without(again), other).toEqual(without(fresh));
        // And the order the two lists are drawn in is the same.
        expect(lists(again), other).toEqual(lists(fresh));
      }
      // The cause, held so the mend is not taken off unseen: the tree was made anew and its material's number is now
      // above the ornaments' kept one, which it was under; by the library's own sort the order would have turned.
      const again = rows();
      const numberOf = (r: readonly Drawn[], part: string): number => r.find((x) => x.part === part && x.solid)!.material.id;
      expect(numberOf(fresh, 'tree')).toBeLessThan(numberOf(fresh, 'ornaments'));
      expect(numberOf(again, 'tree')).toBeGreaterThan(numberOf(again, 'ornaments'));
      expect(lists(plain(again), false).solid).not.toEqual(lists(plain(fresh), false).solid);
      expect(blockout.DRAW_ORDER.length * blockout.DRAW_STEP).toBeLessThan(1);
      scene.dispose();
    }, 240000);

    it(`${name}: holds the same through every door and back, and no door makes one material of a part anew and leaves its fellows`, async () => {
      const { scene, theme, rows, lists, words, blockout } = await page(real);
      const classic = theme('classic');
      scene.setDesign(classic);
      const fresh = rows();
      const level = scene.level;
      const view = scene.view;
      /** The meshes of each part in the order their materials' numbers alone give them: what turns when one material of a part is made anew. */
      const inside = (r: readonly Drawn[]): Record<string, string[]> => {
        const by: Record<string, string[]> = {};
        for (const x of [...r].filter((q) => q.solid).sort((a, b) => a.material.id - b.material.id || (a.path < b.path ? -1 : 1))) (by[x.part] ??= []).push(x.path);
        return by;
      };
      const told: string[] = [];
      let numbers = lists(plain(fresh), false);
      const go = (step: Partial<Design> | { level: string } | { lightsOut: boolean } | { words: boolean }): void => {
        if ('level' in step) scene.setLevel(step.level as typeof level);
        else if ('lightsOut' in step) scene.setView({ ...view, lightsOut: step.lightsOut });
        else if ('words' in step) { words(step.words); scene.setDesign(theme('scandi')); scene.setDesign(classic); }
        else scene.setDesign({ ...classic, ...step } as Design);
      };
      const all = doors(classic);
      // The look's words by the tool's set word: on and off, or off and on, the dressing built anew under each.
      all.push(['the look\'s words turned', [{ words: !real }]]);
      for (const [door, steps] of all) {
        for (const step of steps) go(step);
        scene.setLevel(level);
        scene.setView(view);
        if (steps.some((s) => 'words' in s)) go({ words: real });
        else scene.setDesign(classic);
        const again = rows();
        expect(without(again), door).toEqual(without(fresh));
        expect(lists(again), door).toEqual(lists(fresh));
        // Inside each part whose order the scene does not say mesh by mesh, the materials' numbers stand in the order they stood in.
        const [was, now] = [inside(fresh), inside(again)];
        for (const part of Object.keys(was)) if (!(blockout.DRAW_EACH_OF as readonly string[]).includes(part)) expect(now[part], `${door}: inside the ${part}`).toEqual(was[part]);
        const by = lists(plain(again), false);
        told.push(`${door}: ${JSON.stringify(by.solid) !== JSON.stringify(numbers.solid) ? 'the solid order turned by the numbers alone' : 'solid as it was'}; ${JSON.stringify(by.seeThrough) !== JSON.stringify(numbers.seeThrough) ? 'the see-through order turned by the numbers alone' : 'see-through as it was'}`);
        numbers = by;
      }
      if (process.env.ZZ_OUT) writeFileSync(`${process.env.ZZ_OUT}.${real ? 'real' : 'standin'}.json`, JSON.stringify(told, null, 1));
      scene.dispose();
    }, 480000);

    it(`${name}: gives each part its own step, and says a tie only where the library leaves one to the meshes' numbers`, async () => {
      const { scene, theme, rows, lists, blockout } = await page(real);
      scene.setDesign(theme('classic'));
      const all = rows();
      const solid = all.filter((r) => r.solid);
      const steps = new Map<string, Set<number>>();
      for (const r of solid) steps.set(r.part, (steps.get(r.part) ?? new Set()).add(Math.floor((r.renderOrder % 1) / blockout.DRAW_STEP)));
      for (const [part, set] of steps) expect(set.size, part).toBe(1);
      const parts = blockout.DRAW_ORDER.filter((p) => steps.has(p));
      expect(parts).toEqual(expect.arrayContaining(['tree', 'bulbs', 'room', 'ornaments', 'topper', 'base', 'gifts']));
      expect(parts.map((p) => [...steps.get(p)!][0])).toEqual(parts.map((p) => blockout.DRAW_ORDER.indexOf(p) + 1));
      expect([...steps.keys()].sort()).toEqual([...parts].sort());
      // The ornaments' meshes are ordered one by one: their kept materials' numbers decide nothing among them either.
      expect(blockout.DRAW_EACH_OF).toEqual(['ornaments']);
      const own = solid.filter((r) => r.part === 'ornaments').map((r) => r.renderOrder);
      expect(new Set(own).size).toBe(own.length);
      expect(own.length * blockout.DRAW_EACH).toBeLessThan(blockout.DRAW_STEP);
      // Every mesh the scene draws is some part's, and is told its part's place for a tie.
      for (const r of all) expect(blockout.drawTie(r.object), r.path).toBeGreaterThan(0);
      // The ties the library leaves to the meshes' numbers: see-through meshes at one depth with one said order, and
      // solid ones that share a material besides. Told, and on a page just opened the scene's place is the number's order.
      const tied = (list: readonly Drawn[], key: (r: Drawn) => string): Drawn[][] => {
        const by = new Map<string, Drawn[]>();
        for (const r of list) by.set(key(r), [...(by.get(key(r)) ?? []), r]);
        return [...by.values()].filter((g) => g.length > 1);
      };
      const ties = { seeThrough: tied(all.filter((r) => !r.solid), (r) => `${r.groupOrder}|${r.renderOrder}|${r.z}`), solid: tied(solid, (r) => `${r.groupOrder}|${r.renderOrder}|${r.material.id}|${r.z}`) };
      if (process.env.ZZ_OUT) writeFileSync(`${process.env.ZZ_OUT}.ties.${real ? 'real' : 'standin'}.json`, JSON.stringify({ meshes: all.length, solid: solid.length, seeThrough: all.length - solid.length, ties: { seeThrough: ties.seeThrough.map((g) => g.map((r) => r.path)), solid: ties.solid.map((g) => g.map((r) => r.path)) } }, null, 1));
      for (const group of [...ties.seeThrough, ...ties.solid]) {
        const byNumber = [...group].sort((a, b) => a.id - b.id).map((r) => r.path);
        const byPlace = [...group].sort((a, b) => blockout.drawTie(a.object) - blockout.drawTie(b.object) || a.id - b.id).map((r) => r.path);
        expect(byPlace).toEqual(byNumber);
      }
      expect(lists(all)).toEqual(lists(plain(all), false));
      scene.dispose();
    }, 240000);
  }

  it('keeps a builder\'s own order first, leaves a see-through mesh as its builder made it, and hears a builder that changes its order', async () => {
    const { DRAW_EACH, DRAW_ORDER, DRAW_STEP, drawTie, orderPart, seeThroughSort, solidSort } = await import('../src/scenes/blockout');
    const group = new THREE.Group();
    const mesh = (material: THREE.Material, order = 0): THREE.Mesh => { const m = new THREE.Mesh(new THREE.BufferGeometry(), material); m.renderOrder = order; group.add(m); return m; };
    const solid = mesh(new THREE.MeshBasicMaterial());
    const late = mesh(new THREE.MeshBasicMaterial(), 1);
    const glass = mesh(new THREE.MeshBasicMaterial({ transparent: true }), 1);
    const step = (DRAW_ORDER.indexOf('garland') + 1) * DRAW_STEP;
    for (let n = 0; n < 3; n += 1) {
      orderPart(group, 'garland');
      expect([solid.renderOrder, late.renderOrder, glass.renderOrder]).toEqual([step, 1 + step, 1]);
    }
    // A material that turns see-through takes its mesh back to its builder's order, and back again.
    (solid.material as THREE.Material).transparent = true;
    orderPart(group, 'garland');
    expect(solid.renderOrder).toBe(0);
    (solid.material as THREE.Material).transparent = false;
    late.renderOrder = 3;
    orderPart(group, 'garland');
    expect([solid.renderOrder, late.renderOrder]).toEqual([step, 3 + step]);
    expect([solid, late, glass].map(drawTie)).toEqual([1, 1, 1].map((i) => DRAW_ORDER.indexOf('garland') + i));
    // One by one in a part that asks it.
    orderPart(group, 'ornaments');
    const of = (DRAW_ORDER.indexOf('ornaments') + 1) * DRAW_STEP;
    expect([solid.renderOrder, late.renderOrder, glass.renderOrder]).toEqual([of, 3 + of + DRAW_EACH, 1]);
    expect([solid, late, glass].map(drawTie)).toEqual([1, 1, 1].map((i) => DRAW_ORDER.indexOf('ornaments') + i));
    orderPart(null, 'tree');
    // The sorts are the library's but in a tie: there the scene's place comes before the mesh's number, and a mesh of no part before both.
    const item = (object: THREE.Object3D, id: number, more: Partial<{ z: number; renderOrder: number; material: number; groupOrder: number }> = {}) => ({ id, object, material: { id: more.material ?? 1 }, materialVariant: 0, groupOrder: more.groupOrder ?? 0, renderOrder: more.renderOrder ?? 0, z: more.z ?? 0 });
    const other = new THREE.Mesh();
    expect(drawTie(other)).toBe(0);
    const early = new THREE.Mesh();
    orderPart(early, 'bulbs');
    for (const sort of [solidSort, seeThroughSort]) {
      // A part earlier in the scene's order comes first whatever its mesh's number; inside one part the number decides.
      expect(sort(item(early, 9), item(late, 1))).toBeLessThan(0);
      expect(sort(item(late, 1), item(early, 9))).toBeGreaterThan(0);
      expect(sort(item(solid, 9), item(late, 1))).toBeGreaterThan(0);
      expect(sort(item(other, 9), item(solid, 1))).toBeLessThan(0);
      expect(sort(item(other, 1), item(new THREE.Mesh(), 2))).toBeLessThan(0);
      // A said order and a group's order outrank the place, as in the library.
      expect(sort(item(early, 1, { renderOrder: 1 }), item(late, 2))).toBeGreaterThan(0);
      expect(sort(item(early, 1, { groupOrder: 1 }), item(late, 2))).toBeGreaterThan(0);
    }
    // Depth outranks the place: the near solid thing first, the far see-through thing first; a material's number outranks depth for solid things.
    expect(solidSort(item(late, 1, { z: 0.2 }), item(early, 2, { z: 0.5 }))).toBeLessThan(0);
    expect(seeThroughSort(item(late, 1, { z: 0.2 }), item(early, 2, { z: 0.5 }))).toBeGreaterThan(0);
    expect(solidSort(item(late, 1, { z: 0.2, material: 5 }), item(early, 2, { z: 0.5, material: 4 }))).toBeGreaterThan(0);
  });
});
