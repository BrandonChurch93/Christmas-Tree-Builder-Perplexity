// The boxes' edges crisper and darker (decision (773), point 3 (a); src/world/trim/giftPaper.ts,
// trimSettings.gifts.paperCrisp): ONE TRIAL behind a word that is off. With the word off the paper is today's to
// the byte: its two texts and every number of it. With it on the text is the same text, and two numbers alone
// differ: how much the paper's tone moves over a box's edge (darker now, not paler), and how far that reaches.
// No box, no place and no triangle is the word's to move, and nothing of the cloth or the bows reads it.
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { paperMaterial, paperText, paperUniforms } from '../src/world/trim/giftPaper';
import { trimLight } from '../src/world/trim/light';
import { edgesCrisp, edgesCrispFromAddress, setEdgesCrisp, setWrapLit, trimSettings } from '../src/world/trim/trimSettings';

afterEach(() => {
  setEdgesCrisp(null);
  setWrapLit(null);
});

const P = trimSettings.gifts.paper;
const C = trimSettings.gifts.paperCrisp;
const tree = { lowest: 0.32 };
const COLOURS = ['#B58D62', '#8E1B1B', '#F4EFE6'];

function sumBytes(bytes: Uint8Array): number {
  let h = 2166136261;
  for (let i = 0; i < bytes.length; i += 1) h = Math.imul(h ^ bytes[i]!, 16777619) >>> 0;
  return h;
}
const sumText = (s: string): number => sumBytes(new TextEncoder().encode(s));

/** One paper as it is made: the sums of its two texts, how many numbers of the paper it carries, and their sum. */
function reading(colour: string): number[] {
  const material = paperMaterial(trimLight(tree), colour);
  const list: number[] = [];
  const names = Object.keys(material.uniforms).filter((n) => n.startsWith('uPaper')).sort();
  for (const n of names) {
    const v = material.uniforms[n]!.value as number | THREE.Vector2 | THREE.Vector3 | THREE.Vector4;
    if (typeof v === 'number') list.push(v);
    else list.push(...v.toArray());
  }
  const out = [sumText(material.vertexShader), sumText(material.fragmentShader), names.length, list.length, sumBytes(new Uint8Array(new Float64Array(list).buffer))];
  material.dispose();
  return out;
}

// Today's paper in kraft, a deep red and a pale paper, with its cure and before it: the sums that
// tests/trim-paper-fine.test.ts keeps as SAT and PLAIN, the paper of 412374ad.
const TODAY = [
  [3709118533, 2050794450, 8, 23, 3949406784],
  [3709118533, 2050794450, 8, 23, 2159140186],
  [3709118533, 2050794450, 8, 23, 3135263848],
];
const PLAIN = [
  [3709118533, 3109394896, 7, 21, 2010515217],
  [3709118533, 3109394896, 7, 21, 807515543],
  [3709118533, 3109394896, 7, 21, 627173385],
];

describe('the word of the crisper edges', () => {
  it('is off where no hand and no page says it, and edges=crisp alone says it', () => {
    expect(edgesCrisp()).toBe(false);
    expect(edgesCrispFromAddress('?edges=crisp')).toBe(true);
    expect(edgesCrispFromAddress('?level=high&edges=crisp')).toBe(true);
    for (const search of ['', '?edges', '?edges=1', '?edges=Crisp', '?edge=crisp', '?box=warm']) expect(edgesCrispFromAddress(search), search).toBe(false);
    setEdgesCrisp(true);
    expect(edgesCrisp()).toBe(true);
    setEdgesCrisp(false);
    expect(edgesCrisp()).toBe(false);
  });

  it('off, leaves today\'s paper to the byte: its texts and its numbers, in three colours', () => {
    expect(COLOURS.map(reading)).toEqual(TODAY);
    setEdgesCrisp(false);
    expect(COLOURS.map(reading)).toEqual(TODAY);
  });

  it('touches nothing of the paper as it was before its cure, on or off', () => {
    setWrapLit(false);
    expect(COLOURS.map(reading)).toEqual(PLAIN);
    setEdgesCrisp(true);
    expect(COLOURS.map(reading)).toEqual(PLAIN);
  });
});

describe('the crisper edges', () => {
  it('are the same text with two numbers changed: the tone over an edge, and its reach', () => {
    const today = paperUniforms(COLOURS[0]!);
    setEdgesCrisp(true);
    const crisp = paperUniforms(COLOURS[0]!);
    expect(Object.keys(crisp).sort()).toEqual(Object.keys(today).sort());
    for (const name of Object.keys(today)) {
      if (name === 'uPaperSoft') continue;
      expect([name, JSON.stringify(crisp[name]!.value)]).toEqual([name, JSON.stringify(today[name]!.value)]);
    }
    expect((today.uPaperSoft!.value as THREE.Vector4).toArray()).toEqual([P.edgeLight, P.edgeWide, P.soft, P.softWide]);
    expect((crisp.uPaperSoft!.value as THREE.Vector4).toArray()).toEqual([C.edgeLight, C.edgeWide, P.soft, P.softWide]);
    COLOURS.map(reading).forEach((r, i) => {
      expect(r.slice(0, 4)).toEqual(TODAY[i]!.slice(0, 4));
      expect(r[4]).not.toBe(TODAY[i]![4]);
    });
    const material = paperMaterial(trimLight(tree), COLOURS[0]!);
    expect(material.fragmentShader).toContain(paperText(true));
    material.dispose();
  });

  // Decision (781), point 2: stronger and wider than the first pair; the pairs at -0.78 read as paint and are not kept.
  it('are darker where today\'s are paler, never as dark as the pairs that read as paint, and at most twice as wide', () => {
    expect(P.edgeLight).toBeGreaterThan(0);
    expect(C.edgeLight).toBeLessThan(0);
    expect(C.edgeLight).toBeGreaterThan(-0.78);
    expect(C.edgeWide).toBeGreaterThan(0);
    expect(C.edgeWide).toBeLessThanOrEqual(P.edgeWide * 2);
  });
});
