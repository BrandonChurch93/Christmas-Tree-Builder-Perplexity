// The middle box in a warmer paper (decision (773), point 3 (b); src/world/trim/realGifts.ts and giftPaper.ts,
// trimSettings.gifts.paperWarm): ONE TRIAL behind a word that is off. With the word off the gifts are today's to
// the byte: the paper's texts, its numbers and every corner. With it on ONE gift, the first that carries another,
// wears the pair's paper warmer; the paper's text then carries four lines more, and nothing else differs. No
// box, no place and no triangle is the word's to move, and nothing of the ribbons, the bows or the cloth reads it.
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { paperMaterial, paperOf, paperText } from '../src/world/trim/giftPaper';
import { trimLight } from '../src/world/trim/light';
import type { PackedGift } from '../src/world/trim/packing';
import { buildRealGifts } from '../src/world/trim/realGifts';
import { baseEdge, baseProfile, packGifts } from '../src/world/trim/standin';
import { boxWarm, boxWarmFromAddress, setBoxWarm, setWrapLit, trimSettings } from '../src/world/trim/trimSettings';

afterEach(() => {
  setBoxWarm(null);
  setWrapLit(null);
});

const W = trimSettings.gifts.paperWarm;
const tree = { lowest: 0.32 };
const COLOURS = ['#B58D62', '#8E1B1B', '#F4EFE6'];
const PAIR = ['#B58D62', '#B3121E'] as const;
const CARRIER = 2;

/** Eight gifts; with `carrier`, the third carries another, as the wide box of the first view does. */
function eight(carrier: boolean): PackedGift[] {
  const gifts: PackedGift[] = packGifts(tree, baseEdge(baseProfile('Linen Skirt', tree)), 8, 20261210).map((g) => ({ ...g }));
  if (carrier) gifts[CARRIER]!.carries = true;
  return gifts;
}

function sumBytes(bytes: Uint8Array): number {
  let h = 2166136261;
  for (let i = 0; i < bytes.length; i += 1) h = Math.imul(h ^ bytes[i]!, 16777619) >>> 0;
  return h;
}
const sumText = (s: string): number => sumBytes(new TextEncoder().encode(s));
const flat = (v: unknown): number[] => (typeof v === 'number' ? [v] : (v as THREE.Vector4).toArray());

/** One paper as it is made: the sums of its two texts, how many numbers of the paper it carries, and their sum. */
function reading(colour: string): number[] {
  const material = paperMaterial(trimLight(tree), colour);
  const list: number[] = [];
  const names = Object.keys(material.uniforms).filter((n) => n.startsWith('uPaper')).sort();
  for (const n of names) list.push(...flat(material.uniforms[n]!.value));
  const out = [sumText(material.vertexShader), sumText(material.fragmentShader), names.length, list.length, sumBytes(new Uint8Array(new Float64Array(list).buffer))];
  material.dispose();
  return out;
}

/** The gifts as built: their counts, the sums of every list of every mesh, and the paper's and the ribbon's texts and paper numbers. */
function built(gifts: PackedGift[]): { shape: number[]; paper: string; ribbon: string; numbers: Record<string, number[]> } {
  const real = buildRealGifts(tree, gifts, PAIR);
  const shape: number[] = [real.count, real.meshes, ...real.shapes];
  for (const mesh of real.group.children as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[]) {
    const g = mesh.geometry;
    for (const name of Object.keys(g.attributes).sort()) {
      const a = g.getAttribute(name).array as Float32Array;
      shape.push(sumBytes(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)));
    }
    const index = g.index?.array as Uint32Array | undefined;
    if (index) shape.push(index.length, sumBytes(new Uint8Array(index.buffer, index.byteOffset, index.byteLength)));
  }
  const boxes = real.group.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  const bands = real.group.children[1] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  const numbers: Record<string, number[]> = {};
  for (const n of Object.keys(boxes.material.uniforms).filter((k) => k.startsWith('uPaper')).sort()) numbers[n] = flat(boxes.material.uniforms[n]!.value);
  const out = { shape, paper: boxes.material.fragmentShader, ribbon: bands.material.fragmentShader, numbers };
  real.dispose();
  return out;
}

// Today's paper in kraft, a deep red and a pale paper: the sums tests/trim-paper-fine.test.ts keeps as SAT, the
// paper of 412374ad.
const TODAY = [
  [3709118533, 2050794450, 8, 23, 3949406784],
  [3709118533, 2050794450, 8, 23, 2159140186],
  [3709118533, 2050794450, 8, 23, 3135263848],
];

describe('the word of the warmer box', () => {
  it('is on where no hand says it (decision (838), point 2); a hand turns it off; the word box=warm is still read and changes nothing', () => {
    expect(boxWarm()).toBe(true);
    expect(boxWarmFromAddress('?box=warm')).toBe(true);
    expect(boxWarmFromAddress('?level=high&box=warm')).toBe(true);
    for (const search of ['', '?box', '?box=1', '?box=Warm', '?boxes=warm', '?edges=crisp']) expect(boxWarmFromAddress(search), search).toBe(false);
    setBoxWarm(true);
    expect(boxWarm()).toBe(true);
    setBoxWarm(false);
    expect(boxWarm()).toBe(false);
  });

  it('off by a hand, leaves the gifts of before to the byte: the paper\'s texts and numbers, and every corner of the gifts', () => {
    expect(COLOURS.map(reading)).toEqual(TODAY);
    const none = built(eight(true));
    setBoxWarm(true);
    expect(built(eight(true))).toEqual(none);
    setBoxWarm(false);
    const off = built(eight(true));
    expect(off.shape).toEqual(none.shape);
    expect(sumText(off.paper)).toBe(TODAY[0]![1]);
    expect(off.numbers.uPaperWarm).toBeUndefined();
    expect(off.numbers.uPaperWarmTold).toBeUndefined();
  });
});

describe('the warmer box', () => {
  it('is one gift, the first that carries another, told by its own tone; every corner and every other number stands', () => {
    setBoxWarm(false);
    const off = built(eight(true));
    setBoxWarm(null);
    const on = built(eight(true));
    expect(on.shape).toEqual(off.shape);
    expect(on.ribbon).toBe(off.ribbon);
    expect(on.paper).toContain(paperText(true, true));
    const tone = paperOf(eight(true)[CARRIER]!, CARRIER).tone;
    expect(on.numbers.uPaperWarm).toEqual([Math.fround(tone), ...W.colour]);
    expect(on.numbers.uPaperWarmTold).toEqual([W.told]);
    for (const name of Object.keys(off.numbers)) expect([name, on.numbers[name]]).toEqual([name, off.numbers[name]]);
    expect(Object.keys(on.numbers).length).toBe(Object.keys(off.numbers).length + 2);
  });

  it('warms none where no gift carries another, and none where a hand turns the gifts\' cure off', () => {
    const off = built(eight(false));
    setBoxWarm(true);
    expect(built(eight(false))).toEqual(off);
    setWrapLit(false);
    const plain = built(eight(true));
    expect(plain.paper).toContain(paperText(false));
    expect(plain.numbers.uPaperWarm).toBeUndefined();
  });

  it('adds four lines to the cure\'s text and one factor to its last line, and changes no other letter of it', () => {
    const lit = paperText(true);
    const warm = paperText(true, true);
    expect(paperText(true, false)).toBe(lit);
    expect(paperText(false, true)).not.toContain('uPaperCockle');
    const lines = warm.split('\n');
    const more = lines.filter((l) => l.includes('uPaperWarm') || l.includes('tone3'));
    expect(more.length).toBe(5);
    const back = lines.filter((l) => !(l.includes('uPaperWarm') || l.includes('vec3 tone3'))).join('\n').replace('return uPaper * tone * tone3;', 'return uPaper * tone;');
    expect(back).toBe(lit);
  });

  it('tells its gift apart: no two of the first sixteen gifts stand nearer in tone than twice the text\'s measure', () => {
    const g = eight(false)[0]!;
    const tones = Array.from({ length: 16 }, (_, i) => Math.fround(paperOf(g, i).tone));
    let least = Infinity;
    for (let a = 0; a < 16; a += 1) for (let b = a + 1; b < 16; b += 1) least = Math.min(least, Math.abs(tones[a]! - tones[b]!));
    expect(least).toBeGreaterThan(2 * W.told);
    // A corner carries the tone as a 32-bit number; the measure stands many of its steps wide, and far under a tone's range.
    expect(W.told).toBeGreaterThan(40 * 2 ** -24);
    expect(W.told).toBeLessThan(trimSettings.gifts.tone / 1000);
  });

  // Decision (786), point 1: the eye outranks the number; the weights with the lower blue read as orange kraft.
  it('is warmer and no brighter: more red, less blue, the level within 2 in 100', () => {
    const [r, g, b] = W.colour;
    expect(r).toBeGreaterThan(1.05);
    expect(g).toBeLessThanOrEqual(1);
    expect(b).toBeLessThan(g);
    const level = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    expect(Math.abs(level - 1)).toBeLessThanOrEqual(0.02);
  });
});
