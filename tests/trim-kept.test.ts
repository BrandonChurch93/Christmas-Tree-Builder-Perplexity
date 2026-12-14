// The materials kept from piece to piece (src/world/trim/kept.ts): the star's, the cloth's, the gifts' paper and
// ribbon, and the sheet of shade on the floor (row 132 of kit/REQUESTS.md). As the page does it at a theme change: the old piece let go, then the new one made. The new piece has the
// same material, never let go, with its own numbers in the list the renderer holds; a piece that stands beside it
// has a material of its own, let go with it.
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { growTree } from '../src/world/tree/grow';
import { buildBase, buildGifts, buildTopper } from '../src/world/trim/build';
import { keeper } from '../src/world/trim/kept';
import { baseEdge, baseProfile, packGifts, type StandInPart } from '../src/world/trim/standin';
import { setTrimLook, trimSettings } from '../src/world/trim/trimSettings';

afterEach(() => setTrimLook(null));

const tree = growTree('fraser', 7.5, 20261210);
const other = growTree('spruce', 7.5, 20261210);

/** The material of this name among a piece's meshes. */
function named(part: StandInPart, name: string): THREE.ShaderMaterial {
  let found: THREE.ShaderMaterial | null = null;
  part.group.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
    if (m && m.name === name) found = m;
  });
  expect(found, name).not.toBeNull();
  return found!;
}

/** How often a material is let go from now on. */
function watch(material: THREE.Material): () => number {
  let times = 0;
  material.addEventListener('dispose', () => (times += 1));
  return () => times;
}

const numbers = (list: Record<string, THREE.IUniform>, name: string): number[] => (list[name]!.value as THREE.Vector4).toArray();

describe('the keeper of a material', () => {
  const make = (uniforms: Record<string, THREE.IUniform>): THREE.ShaderMaterial => new THREE.ShaderMaterial({ uniforms });

  it('lends the same material again once it is let go, with every name set anew', () => {
    const lend = keeper(make);
    const a = lend({ uOne: { value: 1 }, uOld: { value: 7 } });
    const list = a.material.uniforms;
    const gone = watch(a.material);
    a.free();
    a.free();
    const b = lend({ uOne: { value: 2 }, uNew: { value: 3 } });
    expect(b.material).toBe(a.material);
    expect(b.material.uniforms).toBe(list);
    expect(Object.keys(list).sort()).toEqual(['uNew', 'uOne']);
    expect(list.uOne!.value).toBe(2);
    expect(gone()).toBe(0);
    b.free();
  });

  it('makes a material of its own for a piece that stands beside the holder, and lets that one go', () => {
    const lend = keeper(make);
    const a = lend({ uOne: { value: 1 } });
    const b = lend({ uOne: { value: 2 } });
    expect(b.material).not.toBe(a.material);
    expect(b.material.uniforms).not.toBe(a.material.uniforms);
    expect(a.material.uniforms.uOne!.value).toBe(1);
    const gone = watch(b.material);
    b.free();
    b.free();
    expect(gone()).toBe(1);
    // The first piece's second word after another piece took the kept material does not take it from that piece.
    a.free();
    const c = lend({ uOne: { value: 3 } });
    expect(c.material).toBe(a.material);
    a.free();
    const d = lend({ uOne: { value: 4 } });
    expect(d.material).not.toBe(c.material);
    expect(c.material.uniforms.uOne!.value).toBe(3);
    d.free();
    c.free();
  });

  it('keeps each kind apart', () => {
    const one = keeper(make);
    const two = keeper(make);
    const a = one({});
    const b = two({});
    expect(b.material).not.toBe(a.material);
    a.free();
    b.free();
  });
});

describe('the star\'s metal from star to star', () => {
  it('is one material, the next star\'s numbers in it and the glow as a new star has it', () => {
    setTrimLook(true);
    const first = buildTopper(tree, 'Gold Star', 'Medium');
    const metal = named(first, 'gold star');
    const gone = watch(metal);
    const list = metal.uniforms;
    const names = Object.keys(list).sort();
    const soft = numbers(list, 'uSoft');
    first.setGlow!(1);
    expect(numbers(list, 'uGlow')[3]).toBe(1);
    first.dispose();
    first.dispose();
    const second = buildTopper(other, 'Gold Star', 'Large');
    expect(named(second, 'gold star')).toBe(metal);
    expect(gone()).toBe(0);
    expect(metal.uniforms).toBe(list);
    expect(Object.keys(list).sort()).toEqual(names);
    // A Large star's own lengths, and no share of the first star's glow.
    expect(numbers(list, 'uSoft')).not.toEqual(soft);
    expect(numbers(list, 'uGlow')[3]).toBe(0);
    second.setGlow!(0.5);
    // A star that stands beside it has a material of its own, with its own numbers, let go with it.
    const beside = buildTopper(tree, 'Gold Star', 'Medium');
    const own = named(beside, 'gold star');
    expect(own).not.toBe(metal);
    expect(own.uniforms).not.toBe(list);
    expect(numbers(own.uniforms, 'uSoft')).toEqual(soft);
    expect(numbers(own.uniforms, 'uGlow')[3]).toBe(0);
    expect(numbers(list, 'uGlow')[3]).toBe(0.5);
    const ownGone = watch(own);
    beside.dispose();
    expect(ownGone()).toBe(1);
    second.dispose();
    expect(gone()).toBe(0);
    const third = buildTopper(tree, 'Gold Star', 'Medium');
    expect(named(third, 'gold star')).toBe(metal);
    expect(numbers(list, 'uSoft')).toEqual(soft);
    third.dispose();
  });
});

describe('the cloth from skirt to skirt', () => {
  it('is one material, the next cloth\'s numbers in it', () => {
    setTrimLook(true);
    const first = buildBase(tree, 'Linen Skirt');
    const cloth = named(first, 'linen cloth');
    const gone = watch(cloth);
    const list = cloth.uniforms;
    const names = Object.keys(list).sort();
    const held = Object.fromEntries(names.map((n) => [n, list[n]]));
    first.dispose();
    first.dispose();
    const second = buildBase(other, 'Linen Skirt');
    expect(named(second, 'linen cloth')).toBe(cloth);
    expect(gone()).toBe(0);
    expect(cloth.uniforms).toBe(list);
    expect(Object.keys(list).sort()).toEqual(names);
    // Every name is the second cloth's own: none is the first cloth's entry left standing.
    for (const n of names) expect(list[n], n).not.toBe(held[n]);
    expect(numbers(list, 'uCloth')).toEqual((held.uCloth!.value as THREE.Vector3).toArray());
    const beside = buildBase(tree, 'Linen Skirt');
    const own = named(beside, 'linen cloth');
    expect(own).not.toBe(cloth);
    expect(own.uniforms).not.toBe(list);
    const ownGone = watch(own);
    beside.dispose();
    expect(ownGone()).toBe(1);
    second.dispose();
    expect(gone()).toBe(0);
  });
});

describe('the gifts\' paper and ribbon from one set of gifts to the next', () => {
  const gifts = (of: typeof tree, n: number) => packGifts(of, baseEdge(baseProfile('Linen Skirt', of)), n, 20261210);

  it('are one material each, the next paper\'s and ribbon\'s colours in them', () => {
    setTrimLook(true);
    const first = buildGifts(tree, gifts(tree, 8), ['#B58D62', '#B3121E']);
    const paper = named(first, 'gift paper');
    const ribbon = named(first, 'gift ribbon');
    expect(ribbon).not.toBe(paper);
    const gone = [watch(paper), watch(ribbon)];
    const lists = [paper.uniforms, ribbon.uniforms];
    const names = lists.map((l) => Object.keys(l).sort());
    const kraft = numbers(paper.uniforms, 'uPaper');
    const red = numbers(ribbon.uniforms, 'uRibbon');
    first.dispose();
    first.dispose();
    const second = buildGifts(other, gifts(other, 3), ['#F4EFE6', '#C9A227']);
    expect(named(second, 'gift paper')).toBe(paper);
    expect(named(second, 'gift ribbon')).toBe(ribbon);
    expect(gone.map((g) => g())).toEqual([0, 0]);
    expect([paper.uniforms, ribbon.uniforms]).toEqual(lists);
    expect(paper.uniforms).toBe(lists[0]);
    expect(ribbon.uniforms).toBe(lists[1]);
    expect([paper.uniforms, ribbon.uniforms].map((l) => Object.keys(l).sort())).toEqual(names);
    expect(numbers(paper.uniforms, 'uPaper')).not.toEqual(kraft);
    expect(numbers(ribbon.uniforms, 'uRibbon')).not.toEqual(red);
    // Gifts that stand beside them have materials of their own, with their own colours, let go with them.
    const beside = buildGifts(tree, gifts(tree, 8), ['#B58D62', '#B3121E']);
    const own = [named(beside, 'gift paper'), named(beside, 'gift ribbon')];
    expect(own[0]).not.toBe(paper);
    expect(own[1]).not.toBe(ribbon);
    expect(numbers(own[0]!.uniforms, 'uPaper')).toEqual(kraft);
    expect(numbers(own[1]!.uniforms, 'uRibbon')).toEqual(red);
    const ownGone = own.map((m) => watch(m!));
    beside.dispose();
    expect(ownGone.map((g) => g())).toEqual([1, 1]);
    second.dispose();
    expect(gone.map((g) => g())).toEqual([0, 0]);
    const third = buildGifts(tree, gifts(tree, 8), ['#B58D62', '#B3121E']);
    expect(named(third, 'gift paper')).toBe(paper);
    expect(numbers(paper.uniforms, 'uPaper')).toEqual(kraft);
    expect(numbers(ribbon.uniforms, 'uRibbon')).toEqual(red);
    third.dispose();
  });
});

describe('the shade on the floor from tree to tree', () => {
  const gifts = (of: typeof tree, n: number) => packGifts(of, baseEdge(baseProfile('Linen Skirt', of)), n, 20261210);

  /** The material of the sheet a piece lays on the floor. */
  function sheetOf(part: StandInPart, name: string): THREE.ShaderMaterial {
    let found: THREE.ShaderMaterial | null = null;
    part.group.traverse((o) => {
      if (o.name === name) found = (o as THREE.Mesh).material as THREE.ShaderMaterial;
    });
    expect(found, name).not.toBeNull();
    return found!;
  }

  it('is one material under the next tree\'s cloth and under gifts on no cloth, never let go', () => {
    setTrimLook(true);
    const first = buildBase(tree, 'Linen Skirt');
    const shade = sheetOf(first, 'base shade on the floor');
    const gone = watch(shade);
    const words = [shade.vertexShader, shade.fragmentShader];
    first.dispose();
    first.dispose();
    // The new tree's cloth: the same material, so the same program, with the sheet's one number in it.
    const second = buildBase(other, 'Linen Skirt');
    expect(sheetOf(second, 'base shade on the floor')).toBe(shade);
    expect(gone()).toBe(0);
    expect(Object.keys(shade.uniforms)).toEqual(['uShare']);
    expect(shade.uniforms.uShare!.value).toBe(trimSettings.floor.share);
    // A cloth that stands beside it has a sheet's material of its own, the same in all it draws, let go with it.
    const beside = buildBase(tree, 'Linen Skirt');
    const own = sheetOf(beside, 'base shade on the floor');
    expect(own).not.toBe(shade);
    expect([own.vertexShader, own.fragmentShader]).toEqual(words);
    expect([own.transparent, own.depthWrite, own.blending, own.blendEquation, own.blendSrc, own.blendDst, own.blendSrcAlpha, own.blendDstAlpha]).toEqual([shade.transparent, shade.depthWrite, shade.blending, shade.blendEquation, shade.blendSrc, shade.blendDst, shade.blendSrcAlpha, shade.blendDstAlpha]);
    expect(own.uniforms.uShare!.value).toBe(trimSettings.floor.share);
    const ownGone = watch(own);
    beside.dispose();
    expect(ownGone()).toBe(1);
    second.dispose();
    expect(gone()).toBe(0);
    // Gifts that stand on no cloth lay the sheet themselves: the kept material again.
    const alone = buildGifts(tree, gifts(tree, 8), ['#B58D62', '#B3121E']);
    expect(sheetOf(alone, 'gift shade on the floor')).toBe(shade);
    alone.dispose();
    alone.dispose();
    expect(gone()).toBe(0);
    const third = buildBase(tree, 'Linen Skirt');
    expect(sheetOf(third, 'base shade on the floor')).toBe(shade);
    third.dispose();
    expect(gone()).toBe(0);
  });
});
