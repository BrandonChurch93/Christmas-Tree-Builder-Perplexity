// The gifts' paper with its fainter and finer mottle (decisions (765), point 4, and (773), points 1 and 2;
// src/world/trim/giftPaper.ts, trimSettings.gifts.paperLit): the paper of every page, turned by no address. It sat
// once behind the word paper=fine, and with no word given it is to the byte the paper that sat. The text is the
// text it was; two numbers alone moved: how far the cockle parts the sheet's brightness, and the size of a patch.
// The paper as it was before its cure (a hand's setWrapLit(false)) is not touched.
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { paperMaterial, paperText, paperUniforms } from '../src/world/trim/giftPaper';
import { trimLight } from '../src/world/trim/light';
import * as settings from '../src/world/trim/trimSettings';
import { setWrapLit, trimSettings } from '../src/world/trim/trimSettings';

afterEach(() => {
  setWrapLit(null);
});

const P = trimSettings.gifts.paper;
const Q = trimSettings.gifts.paperLit;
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

// The paper that sat, in kraft, a deep red and a pale paper: read on Dec 16 at ff9bb0d5 with the word paper=fine
// given by a hand, before the word was taken away.
const SAT = [
  [3709118533, 2050794450, 8, 23, 3949406784],
  [3709118533, 2050794450, 8, 23, 2159140186],
  [3709118533, 2050794450, 8, 23, 3135263848],
];
// A RECORD, held by no test now that no hand reaches it: the paper as it was with the cockle at 0.36 and 0.02 m
// (giftPaper.ts and the numbers of 041779d2). Its texts' sums are SAT's own; its numbers summed to 1730988751,
// 1042229805 and 1798650647.
// The paper before its cure, kept from giftPaper.ts as it stood at 041779d2: not moved by any of this.
const PLAIN = [
  [3709118533, 3109394896, 7, 21, 2010515217],
  [3709118533, 3109394896, 7, 21, 807515543],
  [3709118533, 3109394896, 7, 21, 627173385],
];

describe('the gifts\' paper with its finer mottle', () => {
  it('has no word left: nothing of the trial is told by the settings, and no address turns the paper', () => {
    for (const name of ['paperFine', 'setPaperFine', 'paperFineFromAddress']) expect(name in settings, name).toBe(false);
    expect('paperFine' in trimSettings.gifts).toBe(false);
    try {
      for (const search of ['', '?mode=capture&look=all', '?paper=', '?paper=fine', '?paper=broad', '?level=low&paper=0']) {
        vi.stubGlobal('location', { search });
        expect([search, COLOURS.map(reading)]).toEqual([search, SAT]);
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('with no word given is to the byte the paper that sat at ff9bb0d5 with the word: its texts and its numbers, in three colours', () => {
    expect(COLOURS.map(reading)).toEqual(SAT);
  });

  it('touches nothing of the paper as it was before its cure', () => {
    setWrapLit(false);
    expect(COLOURS.map(reading)).toEqual(PLAIN);
  });

  it('is the text it was, with the cockle at 0.16 and its patch at 0.008 m', () => {
    expect([Q.cockle, Q.cockleSize]).toEqual([0.16, 0.008]);
    const u = paperUniforms(COLOURS[0]!);
    expect((u.uPaperCockle!.value as THREE.Vector2).toArray()).toEqual([0.16, 0.008]);
    const material = paperMaterial(trimLight(tree), COLOURS[0]!);
    expect(material.fragmentShader).toContain(paperText(true));
    material.dispose();
  });

  it('is fainter and finer than it was, and still a patch a first view can tell', () => {
    expect(Q.cockle).toBeGreaterThan(0);
    expect(Q.cockle).toBeLessThanOrEqual(0.36 / 2);
    expect(Q.cockleSize).toBeLessThanOrEqual(0.02 / 2);
    expect(Q.cockleSize).toBeGreaterThan(P.fibre[0]);
    // The text fades the cockle to its mean under 2.5 pixels a patch; a first view shows a gift's face at some
    // 2 mm a pixel (REASONED from the still of 8:07 AM, Dec 16: clouds of 0.04 m some 40 dots across at 2 dots).
    expect(Q.cockleSize / 0.002).toBeGreaterThanOrEqual(2.5);
  });
});
