// The string of beads from far (src/world/trim/beadGlass.ts, trimSettings.beads.glass.string; decision (132),
// point 4b): one rule by a bead's size on the screen alone. What is held here is what can be read without a
// picture: where the rule begins and ends, that it stands in the page's own picture only, that every one of its
// numbers reaches the colour through the rule's own share (so with that share at nothing no sum is changed), and
// that a broadened big bead does not reach the next big bead. What the pictures say (the first view beside S1-G,
// G1's view unmoved) is measured on the pictures, not here.
import { describe, expect, it } from 'vitest';
import { beadGlass } from '../src/world/trim/beadGlass';
import { trimLight } from '../src/world/trim/light';
import { trimSettings } from '../src/world/trim/trimSettings';

const B = trimSettings.beads;
const G = B.glass;
const made = (): { glass: ReturnType<typeof beadGlass>; u: Record<string, { value: any }>; free: () => void } => {
  const light = trimLight({ lowest: 0.32 });
  const glass = beadGlass(light);
  return { glass, u: glass.material.uniforms as Record<string, { value: any }>, free: () => { glass.free(); light.dispose(); } };
};

describe('the string of beads from far', () => {
  it('is whole only where a bead is small on the screen, and ends before the near views begin', () => {
    const [whole, none] = G.string.from;
    expect(whole).toBeGreaterThan(0);
    expect(none).toBeGreaterThan(whole);
    // S1-G's own bead at the first view's distance is 0.011 of the picture's height: there the rule is whole.
    expect(whole).toBeGreaterThanOrEqual(0.011);
    // It ends where the older rule of the glass from far (the facets told together) is still whole: nearer than
    // that the glass is the near glass, kept and closed.
    expect(none).toBeLessThanOrEqual(G.small.from[0]);
  });

  it('carries its numbers to the material as the settings have them', () => {
    const { u, free } = made();
    expect([u.uFarAt!.value.x, u.uFarAt!.value.y, u.uFarAt!.value.z]).toEqual([G.string.from[0], G.string.from[1], G.string.broad]);
    expect([u.uFarLook!.value.x, u.uFarLook!.value.y, u.uFarLook!.value.z, u.uFarLook!.value.w]).toEqual([G.string.flashes, G.string.body, G.string.even, G.string.point]);
    expect([u.uFarTone!.value.x, u.uFarTone!.value.y, u.uFarTone!.value.z]).toEqual([...G.string.tone]);
    free();
  });

  it('stands in the page\'s own picture and not in a picture a glass ball mirrors', () => {
    const { glass, u, free } = made();
    expect(u.uFarOwn!.value).toBe(1);
    glass.setOwn(false);
    expect(u.uFarOwn!.value).toBe(0);
    glass.setOwn(true);
    expect(u.uFarOwn!.value).toBe(1);
    // The share the fragment reads is the vertex's, and the vertex's is nothing in a mirrored picture.
    expect(glass.material.vertexShader).toContain('vFar = (1.0 - smoothstep(uFarAt.x, uFarAt.y, tall)) * uFarOwn;');
    free();
  });

  it('lets each of its numbers reach the picture only through its own share', () => {
    const { glass, free } = made();
    const vertex = glass.material.vertexShader;
    const fragment = glass.material.fragmentShader;
    // Broader by the share alone: 1 where the share is nothing.
    // (and the small bead between two big ones by its own share of that, the seam of drawing 2).
    expect(vertex).toContain('float broad = 1.0 + uFarAt.z * vFar * mix(1.0, uFarSeam.x, lesser);');
    // Every reading of the look's four numbers and of the tone stands inside a mix whose last word is the share
    // (or is the share's own factor), so with the share at nothing each is 1, or the facet's own number.
    const reads = fragment.split('\n').filter((line) => /uFarLook\.|uFarTone/.test(line) && !/^\s*uniform /.test(line));
    expect(reads.length).toBeGreaterThan(0);
    const inside = /mix\(1\.0, uFarLook\.[xyw], vFar\)|mix\(stands, 1\.0, uFarLook\.z \* vFar\)|mix\(vec3\(1\.0\), uFarTone, vFar\)/g;
    for (const line of reads) {
      const named = (line.match(/uFarLook\.[xyzw]|uFarTone/g) ?? []).length;
      expect((line.match(inside) ?? []).length, line.trim()).toBe(named);
    }
    free();
  });

  // DRAWING 2 (kept, decision (233)): the far bead as glass. A blot, three white dots and the seam.
  it('carries drawing 2\'s numbers to the material as the settings have them', () => {
    const { u, free } = made();
    const S = G.string;
    expect([u.uFarBlot!.value.x, u.uFarBlot!.value.y, u.uFarBlot!.value.z, u.uFarBlot!.value.w]).toEqual([S.blot.at, S.blot.wide[0], S.blot.wide[1], S.blot.vary]);
    expect([u.uFarBlotTone!.value.x, u.uFarBlotTone!.value.y, u.uFarBlotTone!.value.z]).toEqual([...S.blot.tone]);
    expect([u.uFarGlint!.value.x, u.uFarGlint!.value.y, u.uFarGlint!.value.z, u.uFarGlint!.value.w]).toEqual([S.glint.at, S.glint.wide[0], S.glint.wide[1], S.glint.gain]);
    expect([u.uFarSeam!.value.x, u.uFarSeam!.value.y]).toEqual([S.seam.broad, S.seam.light]);
    free();
  });

  it('lets the blot, the white dots and the seam reach the picture only through the rule\'s share', () => {
    const { glass, free } = made();
    const fragment = glass.material.fragmentShader;
    // Each is nothing where the share is nothing ...
    expect(fragment).toContain('float blot = (1.0 - smoothstep(uFarBlot.y, uFarBlot.z, reach)) * vFar;');
    expect(fragment).toContain('float glint = (1.0 - smoothstep(uFarGlint.y, uFarGlint.z, nearest)) * vFar;');
    // ... and the three stand in the colour as shares that are 1 there; the white dots stay out of the blot.
    expect(fragment).toContain('vec3 marked = mix(vec3(1.0), uFarBlotTone, blot) * (mix(1.0, uFarGlint.w, glint * (1.0 - blot)) * mix(1.0, uFarSeam.y, vFar * vOwn.w));');
    // The tone, the gain and the seam's light are read nowhere else.
    const reads = fragment.split('\n').filter((line) => /uFarBlotTone|uFarGlint\.w|uFarSeam/.test(line) && !/^\s*uniform /.test(line));
    expect(reads.length).toBe(1);
    free();
  });

  it('places the blot and the white dots by the bead, not by the screen or the lens', () => {
    const { glass, free } = made();
    const vertex = glass.material.vertexShader;
    // The bead's two lines and its two numbers come from its number along the string alone, and the lines are
    // turned as the bead is placed: (216) point 2a.
    expect(vertex).toContain('vec2 who = vec2(float(gl_InstanceID) * 3.0 + part * 0.5, 91.0);');
    const own = vertex.split('\n').filter((line) => /^\s*(vOwn|vOwnB|vOwnTwo) = /.test(line));
    expect(own.length).toBe(3);
    for (const line of own) {
      expect(line, line.trim()).toContain('hash1(who');
      expect(line, line.trim()).not.toMatch(/viewMatrix|projectionMatrix|cameraPosition|tall|middle/);
    }
    expect(own.filter((line) => line.includes('mat3(placed) *')).length).toBe(2);
    free();
  });

  it('keeps the seam and the blot within what they are', () => {
    const S = G.string;
    // The small bead takes none or some of the broadening, never more than the big one, and is not lighter than it.
    expect(S.seam.broad).toBeGreaterThanOrEqual(0);
    expect(S.seam.broad).toBeLessThanOrEqual(1);
    expect(S.seam.light).toBeGreaterThan(0);
    expect(S.seam.light).toBeLessThanOrEqual(1);
    // The blot lies inside the bead: its place and the far edge of its easing stay within the half breadth.
    expect(S.blot.at + S.blot.wide[1]).toBeLessThan(1);
    expect(S.blot.wide[0]).toBeLessThan(S.blot.wide[1]);
    expect(S.glint.wide[0]).toBeLessThan(S.glint.wide[1]);
    // It is a dark cool blot (blue leads) and the dots are lighter than the body.
    expect(S.blot.tone[2]).toBeGreaterThan(Math.max(S.blot.tone[0], S.blot.tone[1]));
    expect(Math.max(...S.blot.tone)).toBeLessThan(1);
    expect(S.glint.gain).toBeGreaterThan(1);
  });

  it('draws a broadened big bead short of the next big bead', () => {
    // Big and small stand by turns, one on every piece the stand-in lays, 0.017 m apart: two big beads stand
    // 0.034 m apart. Broadened, a big bead may take the small one between into itself (from far the string
    // reads as its big beads, as S1-G's does) but does not reach the next big one.
    const pair = 2 * 0.017;
    expect(B.big * (1 + G.string.broad)).toBeLessThan(pair);
    expect(G.string.broad).toBeGreaterThanOrEqual(0);
  });
});
