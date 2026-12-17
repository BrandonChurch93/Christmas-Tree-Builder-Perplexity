// The gifts' cure for the first view (decision (725), point 3), ON at every level by the lead's decision (733),
// point 2; no address turns it. A hand (setWrapLit(false)) still gives the paper as it was, to the letter and the
// bit, so that the two can be set side by side. With the cure: the paper gives back more of its light, the creases
// of its folded ends are darker and wider, and a handled sheet's cockle stands in a text of its own. The paper's
// colour does not move.
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { PAPER_GLSL, paperLent, paperMaterial, paperText, paperUniforms } from '../src/world/trim/giftPaper';
import { trimLight } from '../src/world/trim/light';
import { setWrapLit, trimSettings, wrapLit } from '../src/world/trim/trimSettings';

afterEach(() => {
  setWrapLit(null);
});

const P = trimSettings.gifts.paper;
const Q = trimSettings.gifts.paperLit;
const tree = { lowest: 0.32 };
const KRAFT = '#B58D62';
const four = (v: unknown): number[] => (v as THREE.Vector4).toArray();

describe('the gifts\' cure (decision (733), point 2)', () => {
  it('is on where nothing says otherwise', () => {
    expect(wrapLit()).toBe(true);
  });

  it('is turned by no address, and by a hand alone', () => {
    try {
      for (const search of ['', '?mode=capture&look=all', '?wrap=', '?wrap=plain', '?wrap=lit', '?linen=deep']) {
        vi.stubGlobal('location', { search });
        expect([search, wrapLit()]).toEqual([search, true]);
      }
      setWrapLit(false);
      expect(wrapLit()).toBe(false);
      setWrapLit(null);
      expect(wrapLit()).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('the paper\'s two texts', () => {
  const plain = paperText(false);
  const lit = paperText(true);

  it('has no cockle without the cure, and the piece the others read is the plain one', () => {
    expect(plain).not.toContain('uPaperCockle');
    expect(PAPER_GLSL).toBe(plain);
  });

  it('is the plain text with two pieces set in, and nothing else moved', () => {
    const from = lit.indexOf('\nuniform vec2 uPaperCockle;');
    const to = lit.indexOf('\n', from + 1);
    const line = lit.indexOf('\n  tone *= 1.0 + uPaperCockle.x');
    const after = lit.indexOf('\n', line + 1);
    expect(from).toBeGreaterThan(0);
    expect(line).toBeGreaterThan(to);
    expect(lit.slice(0, from) + lit.slice(to, line) + lit.slice(after)).toBe(plain);
  });

  it('fades the cockle to its mean before a patch is too small to be told, and keeps the paper\'s mean', () => {
    expect(lit).toContain('smoothstep(1.0, 2.5, uPaperCockle.y / px)');
    expect(lit).toContain('+ 0.5 * noise2(at * 2.3 / uPaperCockle.y + wrap.w * 57.0) - 0.75);');
  });
});

describe('the cure\'s numbers', () => {
  it('gives back more of the light, never more than the whole, and shades a crease stronger and wider', () => {
    expect(Q.take).toBeGreaterThan(P.take);
    expect(Q.take).toBeLessThanOrEqual(1);
    expect(Q.crease).toBeGreaterThan(P.crease);
    expect(Q.crease).toBeLessThan(1);
    expect(Q.creaseWide).toBeGreaterThan(P.creaseWide);
  });

  it('keeps the cockle a part of the sheet: no patch under half the paper\'s own brightness', () => {
    expect(Q.cockle).toBeGreaterThan(0);
    expect(1 - Q.cockle * 0.75).toBeGreaterThan(0.5);
    expect(Q.cockleSize).toBeGreaterThan(P.fibre[0]);
  });
});

describe('the paper as it is made', () => {
  it('is as it was where a hand turns the cure off: the plain text and the paper\'s own numbers', () => {
    setWrapLit(false);
    const material = paperMaterial(trimLight(tree), KRAFT);
    const u = material.uniforms;
    expect(material.fragmentShader).toContain(paperText(false));
    expect(material.fragmentShader).not.toContain('uPaperCockle');
    expect(u.uPaperCockle).toBeUndefined();
    expect(four(u.uPaperFold!.value)).toEqual([P.crease, P.creaseWide, P.low, P.lowReach]);
    expect((u.uPaperAnswer!.value as THREE.Vector2).toArray()).toEqual([P.grey, P.take]);
    material.dispose();
  });

  it('carries the cure\'s numbers where nothing says otherwise, in the text with the cockle, and the same colour', () => {
    const plain = paperUniforms(KRAFT, false);
    const material = paperMaterial(trimLight(tree), KRAFT);
    const u = material.uniforms;
    expect(material.fragmentShader).toContain(paperText(true));
    expect((u.uPaperCockle!.value as THREE.Vector2).toArray()).toEqual([Q.cockle, Q.cockleSize]);
    expect(four(u.uPaperFold!.value)).toEqual([Q.crease, Q.creaseWide, P.low, P.lowReach]);
    expect((u.uPaperAnswer!.value as THREE.Vector2).toArray()).toEqual([P.grey, Q.take]);
    expect((u.uPaper!.value as THREE.Vector3).toArray()).toEqual((plain.uPaper!.value as THREE.Vector3).toArray());
    expect(four(u.uPaperGrain!.value)).toEqual(four(plain.uPaperGrain!.value));
    expect(four(u.uPaperSoft!.value)).toEqual(four(plain.uPaperSoft!.value));
    for (const name of /uniform \w+ (\w+)/g[Symbol.matchAll](paperText(true))) expect(u[name[1]!]).toBeDefined();
    material.dispose();
  });

  it('keeps one material for the plain paper and another for the cure', () => {
    const light = trimLight(tree);
    setWrapLit(false);
    const a = paperLent(light, KRAFT);
    const plain = a.material;
    a.free();
    setWrapLit(null);
    const b = paperLent(light, KRAFT);
    expect(b.material).not.toBe(plain);
    expect(b.material.uniforms.uPaperCockle).toBeDefined();
    b.free();
    setWrapLit(false);
    const again = paperLent(light, KRAFT);
    expect(again.material).toBe(plain);
    expect(again.material.uniforms.uPaperCockle).toBeUndefined();
    again.free();
  });
});
