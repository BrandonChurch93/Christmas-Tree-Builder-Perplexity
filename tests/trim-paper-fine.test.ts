// The gifts' paper with a fainter and finer mottle (decision (765), point 4; src/world/trim/giftPaper.ts,
// trimSettings.gifts.paperFine): ONE TRIAL behind a word that is off. With the word off the paper is today's to the
// byte: its two texts and every number of it. With it on the text is the same text, and two numbers alone differ:
// how far the cockle parts the sheet's brightness, and the size of a patch of it. No box, no place and no triangle
// is the word's to move.
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { paperMaterial, paperText, paperUniforms } from '../src/world/trim/giftPaper';
import { trimLight } from '../src/world/trim/light';
import { buildRealGifts } from '../src/world/trim/realGifts';
import { baseEdge, baseProfile, packGifts } from '../src/world/trim/standin';
import { paperFine, paperFineFromAddress, setPaperFine, setWrapLit, trimSettings } from '../src/world/trim/trimSettings';

afterEach(() => {
  setPaperFine(null);
  setWrapLit(null);
});

const Q = trimSettings.gifts.paperLit;
const F = trimSettings.gifts.paperFine;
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

// Today's paper in kraft, a deep red and a pale paper. Kept on Dec 16 from giftPaper.ts as it stood at 041779d2,
// read beside this file's with the word off in one run: the same, with the cure and with the cure off by a hand.
const TODAY = [
  [3709118533, 2050794450, 8, 23, 1730988751],
  [3709118533, 2050794450, 8, 23, 1042229805],
  [3709118533, 2050794450, 8, 23, 1798650647],
];
const TODAY_PLAIN = [
  [3709118533, 3109394896, 7, 21, 2010515217],
  [3709118533, 3109394896, 7, 21, 807515543],
  [3709118533, 3109394896, 7, 21, 627173385],
];

describe('the word of the finer paper', () => {
  it('is off where no hand and no page says it, and paper=fine alone says it', () => {
    expect(paperFine()).toBe(false);
    expect(paperFineFromAddress('?paper=fine')).toBe(true);
    expect(paperFineFromAddress('?level=high&paper=fine')).toBe(true);
    for (const search of ['', '?paper', '?paper=1', '?paper=Fine', '?papers=fine', '?wrap=fine']) expect(paperFineFromAddress(search), search).toBe(false);
    setPaperFine(true);
    expect(paperFine()).toBe(true);
    setPaperFine(false);
    expect(paperFine()).toBe(false);
  });

  it('off, leaves today\'s paper to the byte: its texts and its numbers, in three colours', () => {
    expect(COLOURS.map(reading)).toEqual(TODAY);
    setPaperFine(false);
    expect(COLOURS.map(reading)).toEqual(TODAY);
  });

  it('touches nothing of the paper as it was before its cure, on or off', () => {
    setWrapLit(false);
    expect(COLOURS.map(reading)).toEqual(TODAY_PLAIN);
    setPaperFine(true);
    expect(COLOURS.map(reading)).toEqual(TODAY_PLAIN);
  });
});

describe('the finer paper', () => {
  it('is the same text with two numbers changed: the cockle fainter, its patch finer', () => {
    const today = paperUniforms(COLOURS[0]!);
    setPaperFine(true);
    const fine = paperUniforms(COLOURS[0]!);
    expect(Object.keys(fine).sort()).toEqual(Object.keys(today).sort());
    for (const name of Object.keys(today)) {
      if (name === 'uPaperCockle') continue;
      expect([name, JSON.stringify(fine[name]!.value)]).toEqual([name, JSON.stringify(today[name]!.value)]);
    }
    expect((today.uPaperCockle!.value as THREE.Vector2).toArray()).toEqual([Q.cockle, Q.cockleSize]);
    expect((fine.uPaperCockle!.value as THREE.Vector2).toArray()).toEqual([F.cockle, F.cockleSize]);
    const read = COLOURS.map(reading);
    read.forEach((r, i) => {
      expect(r.slice(0, 4)).toEqual(TODAY[i]!.slice(0, 4));
      expect(r[4]).not.toBe(TODAY[i]![4]);
    });
    const material = paperMaterial(trimLight(tree), COLOURS[0]!);
    expect(material.fragmentShader).toContain(paperText(true));
    material.dispose();
  });

  it('is fainter and finer than today\'s, and still a patch a first view can tell', () => {
    expect(F.cockle).toBeGreaterThan(0);
    expect(F.cockle).toBeLessThanOrEqual(Q.cockle / 2);
    expect(F.cockleSize).toBeLessThanOrEqual(Q.cockleSize / 2);
    // The text fades the cockle to its mean under 2.5 pixels a patch; a first view shows a gift's face at some
    // 2 mm a pixel (REASONED from the still of 8:07 AM, Dec 16: clouds of 0.04 m some 40 dots across at 2 dots).
    expect(F.cockleSize / 0.002).toBeGreaterThanOrEqual(2.5);
  });

  it('moves no box and adds no triangle: the gifts are built the same, word on and word off', () => {
    const profile = baseProfile('Linen Skirt', tree);
    const gifts = packGifts(tree, baseEdge(profile), 8, 20261210);
    const count = (): number[] => {
      const built = buildRealGifts(tree, gifts, ['#B58D62', '#B3121E']);
      const out: number[] = [built.count, built.meshes, ...built.shapes];
      built.group.traverse((o) => {
        const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
        if (!g) return;
        out.push(g.index ? g.index.count : g.getAttribute('position').count, sumBytes(new Uint8Array((g.getAttribute('position').array as Float32Array).buffer)));
      });
      built.dispose();
      return out;
    };
    const off = count();
    setPaperFine(true);
    const on = count();
    expect(off.length).toBeGreaterThan(0);
    expect(on).toEqual(off);
  });
});
