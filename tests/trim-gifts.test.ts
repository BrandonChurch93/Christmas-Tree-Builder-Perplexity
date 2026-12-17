// The real gifts (src/world/trim/): each piece inside the measures the packing rule declares for a gift, the same
// bytes twice, and no gift cutting into another.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { floorShadeAt, floorShadeMaterial, floorShadeReach, floorShadeShape, joinFloorShade, rimShadeAt, rimShadeShape } from '../src/world/trim/floorShade';
import { boxShape } from '../src/world/trim/giftBox';
import { PAPER_GLSL, paperMaterial, paperOf, paperSheet } from '../src/world/trim/giftPaper';
import { trimLight } from '../src/world/trim/light';
import { ribbonMaterial, ribbonShape, ribbonWidth } from '../src/world/trim/giftRibbon';
import { BOW_RISE, bowOf, bowShape } from '../src/world/trim/giftBow';
import { flatsOf, outsideFlat, rimAt, skirtRule } from '../src/world/trim/skirt';
import { baseEdge, baseProfile, packGifts } from '../src/world/trim/standin';
import { setBowsBroad, trimSettings } from '../src/world/trim/trimSettings';

const G = trimSettings.gifts;
const tree = { lowest: 0.32 };
const gifts = packGifts(tree, baseEdge(baseProfile('Linen Skirt', tree)), 8, 20261210);
const foot = trimSettings.skirt.thick;

function sum(a: Float32Array | Uint32Array): number {
  let h = 2166136261;
  const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  for (let i = 0; i < bytes.length; i += 1) h = Math.imul(h ^ bytes[i]!, 16777619) >>> 0;
  return h;
}

describe('the boxes of the gifts', () => {
  it('are the same boxes twice, to the byte, at each of the three shapes', () => {
    for (const level of [0, 1, 2] as const) {
      for (const g of gifts) {
        const a = boxShape(g, level, foot);
        const b = boxShape(g, level, foot);
        expect([sum(a.positions), sum(a.normals), sum(a.sheet), sum(a.index)]).toEqual([sum(b.positions), sum(b.normals), sum(b.sheet), sum(b.index)]);
      }
    }
  });

  it('have the triangles their shapes say: five sides, the strips of the soft edges round each', () => {
    for (const level of [0, 1, 2] as const) {
      const lines = 2 * (G.shapes[level].edge + 1);
      expect(boxShape(gifts[0]!, level, foot).triangles).toBe(5 * (lines - 1) * (lines - 1) * 2);
    }
    // 490 since the edges were made rounder (decision (812), 5 (a)): three strips round each edge where two were, 250 before.
    expect(boxShape(gifts[0]!, 0, foot).triangles).toBe(490);
    expect(boxShape(gifts[0]!, 2, foot).triangles).toBe(90);
  });

  it('stand inside the box the packing rule declares, on the cloth, their top at the gift\'s own height', () => {
    expect(gifts.length).toBe(8);
    const flats = flatsOf(gifts);
    gifts.forEach((g, i) => {
      for (const level of [0, 1, 2] as const) {
        const s = boxShape(g, level, foot);
        let top = -Infinity;
        let low = Infinity;
        let widest = -Infinity;
        for (let o = 0; o < s.positions.length; o += 3) {
          const out = outsideFlat(flats[i]!, s.positions[o]!, s.positions[o + 2]!);
          expect(out, `gift ${i}: a corner stands ${out} m outside its footprint`).toBeLessThanOrEqual(1e-6);
          widest = Math.max(widest, out);
          top = Math.max(top, s.positions[o + 1]!);
          low = Math.min(low, s.positions[o + 1]!);
        }
        expect(top).toBeCloseTo(g.height, 6);
        expect(low).toBeGreaterThanOrEqual(foot - 1e-6);
        expect(low).toBeLessThan(foot + G.edge);
        // Its sides reach the footprint's own sides.
        expect(widest).toBeGreaterThan(-1e-6);
      }
    });
  });

  it('have soft edges: no corner in the sharp edge of the declared box, and every normal one long and pointing out', () => {
    gifts.forEach((g, i) => {
      const s = boxShape(g, 0, foot);
      const cos = Math.cos(g.turn);
      const sin = Math.sin(g.turn);
      const soft = Math.min(G.edge, g.width / 6, g.depth / 6, (g.height - foot) / 6);
      for (let o = 0; o < s.positions.length; o += 3) {
        const dx = s.positions[o]! - g.x;
        const dz = s.positions[o + 2]! - g.z;
        const across = g.width / 2 - Math.abs(dx * cos - dz * sin);
        const deep = g.depth / 2 - Math.abs(dx * sin + dz * cos);
        const under = g.height - s.positions[o + 1]!;
        // Of the three distances to the box's faces, the two least are never both under a quarter of the soft edge.
        const [least, next] = [across, deep, under].sort((a, b) => a - b);
        expect(Math.max(least!, next!), `gift ${i}: a corner stands in a sharp edge`).toBeGreaterThan(soft * 0.25);
        const [nx, ny, nz] = [s.normals[o]!, s.normals[o + 1]!, s.normals[o + 2]!];
        expect(Math.hypot(nx, ny, nz)).toBeCloseTo(1, 5);
        // Out: away from the box's middle line, or up.
        expect(nx * dx + nz * dz + ny * (s.positions[o + 1]! - (foot + g.height) / 2)).toBeGreaterThan(0);
      }
      // Each triangle faces the way its corners' normals do.
      for (let t = 0; t < s.index.length; t += 3) {
        const [a, b, c] = [s.index[t]! * 3, s.index[t + 1]! * 3, s.index[t + 2]! * 3];
        const ux = s.positions[b]! - s.positions[a]!;
        const uy = s.positions[b + 1]! - s.positions[a + 1]!;
        const uz = s.positions[b + 2]! - s.positions[a + 2]!;
        const vx = s.positions[c]! - s.positions[a]!;
        const vy = s.positions[c + 1]! - s.positions[a + 1]!;
        const vz = s.positions[c + 2]! - s.positions[a + 2]!;
        const facing = (uy * vz - uz * vy) * s.normals[a]! + (uz * vx - ux * vz) * s.normals[a + 1]! + (ux * vy - uy * vx) * s.normals[a + 2]!;
        expect(facing, `gift ${i}: triangle ${t / 3} is wound the wrong way`).toBeGreaterThan(0);
      }
    });
  });

  it('do not cut into one another', () => {
    const flats = flatsOf(gifts);
    gifts.forEach((g, i) => {
      const s = boxShape(g, 0, foot);
      flats.forEach((f, j) => {
        if (i === j) return;
        for (let o = 0; o < s.positions.length; o += 3) {
          expect(outsideFlat(f, s.positions[o]!, s.positions[o + 2]!), `gift ${i} has a corner inside gift ${j}`).toBeGreaterThan(0);
        }
      });
    });
  });
});

describe('the paper of the gifts', () => {
  it('is the same paper twice, to the byte, and no two gifts have one tone', () => {
    const tones = gifts.map((g, i) => paperOf(g, i).tone);
    expect(new Set(tones).size).toBe(gifts.length);
    for (const t of tones) expect(Math.abs(t - 1)).toBeLessThanOrEqual(G.tone);
    gifts.forEach((g, i) => {
      const shape = boxShape(g, 0, foot);
      expect(sum(paperSheet(g, i, shape))).toBe(sum(paperSheet(g, i, shape)));
    });
  });

  it('keeps a gift its paper when gifts are added after it', () => {
    const fewer = packGifts(tree, baseEdge(baseProfile('Linen Skirt', tree)), 3, 20261210);
    fewer.forEach((g, i) => expect(paperOf(g, i).tone).toBe(paperOf(gifts[i]!, i).tone));
  });

  it('folds the paper on the two smaller upright sides of a box, and says each side as wide and as tall as it is', () => {
    gifts.forEach((g, i) => {
      const shape = boxShape(g, 0, foot);
      const paper = paperSheet(g, i, shape);
      const across = g.width >= g.depth;
      for (let c = 0; c < paper.length / 4; c += 1) {
        const side = shape.sheet[c * 3 + 2]!;
        const kind = paper[c * 4 + 2]! % 3;
        const end = side >= 3 ? across : side >= 1 ? !across : false;
        expect(kind).toBe(side === 0 ? 0 : end ? 2 : 1);
        const wide = side === 0 || side === 1 || side === 2 ? g.width : g.depth;
        const tall = side === 0 ? g.depth : g.height - foot;
        expect(paper[c * 4]!).toBeCloseTo(wide / 2, 5);
        expect(paper[c * 4 + 1]!).toBeCloseTo(tall / 2, 5);
        expect(Math.abs(shape.sheet[c * 3]!)).toBeLessThanOrEqual(paper[c * 4]! + 1e-6);
      }
    });
  });

  it('is one material under the tree\'s light, with every number its rule reads', () => {
    const light = trimLight(tree);
    const material = paperMaterial(light, '#B58D62');
    for (const name of ['uPaper', 'uPaperGrain', 'uPaperFold', 'uPaperSheen', 'uPaperAnswer', 'uLevel', 'uToTree', 'uTrimCrown']) {
      expect(material.uniforms[name], `the paper's material has no ${name}`).toBeDefined();
      expect(material.fragmentShader).toContain(name);
    }
    for (const name of /uniform \w+ (\w+)/g[Symbol.matchAll](PAPER_GLSL)) expect(material.uniforms[name[1]!]).toBeDefined();
    // No side carries the soft creases of a handled sheet: S1e's and B1's lie smooth, an end shows its folds alone.
    const softOn = material.uniforms.uPaperSoftOn!.value as { x: number; y: number; z: number };
    expect([softOn.x, softOn.y, softOn.z]).toEqual([0, 0, 0]);
    expect(PAPER_GLSL).toContain('uPaperSoftOn.z : kind > 0.5 ? uPaperSoftOn.y : uPaperSoftOn.x');
    // The colour is taken as linear light: kraft's red is brighter than its blue.
    const colour = material.uniforms.uPaper!.value as { x: number; z: number };
    expect(colour.x).toBeGreaterThan(colour.z);
    expect(colour.x).toBeLessThan(0xb5 / 255);
    material.dispose();
    light.dispose();
  });
});

describe('the ribbon of the gifts', () => {
  const R = G.ribbon;
  // What the stand-in's ribbon took past a gift's box: giftNear (src/world/trim/standin.ts) holds that much clear.
  const held = /const RIBBON_PROUD = ([\d.]+);/.exec(readFileSync(new URL('../src/world/trim/standin.ts', import.meta.url), 'utf8'));

  it('is the same ribbon twice, to the byte, at each of the three shapes', () => {
    for (const level of [0, 1, 2] as const) {
      gifts.forEach((g, i) => {
        const a = ribbonShape(g, i, level, foot);
        const b = ribbonShape(g, i, level, foot);
        expect([sum(a.positions), sum(a.normals), sum(a.threads), sum(a.band), sum(a.index)]).toEqual([sum(b.positions), sum(b.normals), sum(b.threads), sum(b.band), sum(b.index)]);
      });
    }
  });

  it('has the triangles its shapes say: two bands, each over two soft edges', () => {
    for (const level of [0, 1, 2] as const) expect(ribbonShape(gifts[0]!, 0, level, foot).triangles).toBe(2 * (4 * G.shapes[level].edge + 6));
    // 36 with three strips over each soft edge (decision (812), 5 (a)); 28 with two.
    expect(ribbonShape(gifts[0]!, 0, 0, foot).triangles).toBe(36);
    expect(ribbonShape(gifts[0]!, 0, 2, foot).triangles).toBe(20);
  });

  it('is as wide as its rule says, no two gifts alike, and a gift keeps its width when gifts are added', () => {
    const widths = gifts.map((g, i) => ribbonWidth(g, i));
    for (const w of widths) {
      expect(w).toBeGreaterThanOrEqual(R.least);
      expect(w).toBeLessThanOrEqual(R.most);
    }
    expect(new Set(widths.map((w, i) => `${w} ${gifts[i]!.width} ${gifts[i]!.depth} ${gifts[i]!.height}`)).size).toBe(gifts.length);
    const fewer = packGifts(tree, baseEdge(baseProfile('Linen Skirt', tree)), 3, 20261210);
    fewer.forEach((g, i) => expect(ribbonWidth(g, i)).toBe(widths[i]));
  });

  it('lies proud of the paper and inside what the stand-in\'s ribbon took past a gift\'s box', () => {
    expect(held, 'src/world/trim/standin.ts no longer says RIBBON_PROUD in one line: giftNear held that much clear round a gift, and the real ribbon lies inside it').not.toBeNull();
    const most = Number(held![1]);
    expect(2 * R.proud).toBeLessThanOrEqual(most);
    for (const level of [0, 1, 2] as const) {
      gifts.forEach((g, i) => {
        const s = ribbonShape(g, i, level, foot);
        const cos = Math.cos(g.turn);
        const sin = Math.sin(g.turn);
        for (let c = 0; c < s.positions.length / 3; c += 1) {
          const dx = s.positions[c * 3]! - g.x;
          const dz = s.positions[c * 3 + 2]! - g.z;
          const x = dx * cos - dz * sin;
          const z = dx * sin + dz * cos;
          const y = s.positions[c * 3 + 1]!;
          const out = Math.max(Math.abs(x) - g.width / 2, Math.abs(z) - g.depth / 2, y - g.height);
          expect(out).toBeLessThanOrEqual(2 * R.proud + 1e-6);
          expect(y).toBeGreaterThanOrEqual(foot - 1e-6);
          // Proud of the paper: on a flat face outside the box, over a soft edge never deeper than that edge is round.
          expect(out).toBeGreaterThan(-G.edge);
          if (Math.abs(s.normals[c * 3 + 1]!) < 1e-6 || s.normals[c * 3 + 1]! > 1 - 1e-6) expect(out).toBeGreaterThanOrEqual(R.proud - 1e-6);
        }
      });
    }
  });

  it('faces outward, runs along its threads, and its corners turn the way its faces do', () => {
    gifts.forEach((g, i) => {
      const s = ribbonShape(g, i, 0, foot);
      for (let c = 0; c < s.normals.length / 3; c += 1) {
        const n = [s.normals[c * 3]!, s.normals[c * 3 + 1]!, s.normals[c * 3 + 2]!];
        const t = [s.threads[c * 3]!, s.threads[c * 3 + 1]!, s.threads[c * 3 + 2]!];
        expect(Math.hypot(...n)).toBeCloseTo(1, 5);
        expect(Math.hypot(...t)).toBeCloseTo(1, 5);
        expect(n[0]! * t[0]! + n[1]! * t[1]! + n[2]! * t[2]!).toBeCloseTo(0, 5);
        // Outward: away from the box's upright middle line, or up.
        const away = n[0]! * (s.positions[c * 3]! - g.x) + n[2]! * (s.positions[c * 3 + 2]! - g.z);
        expect(away + n[1]!).toBeGreaterThan(0);
      }
      for (let k = 0; k < s.index.length; k += 3) {
        const [a, b, c] = [s.index[k]!, s.index[k + 1]!, s.index[k + 2]!];
        const p = (q: number): number[] => [s.positions[q * 3]!, s.positions[q * 3 + 1]!, s.positions[q * 3 + 2]!];
        const [pa, pb, pc] = [p(a), p(b), p(c)];
        const e1 = [pb[0]! - pa[0]!, pb[1]! - pa[1]!, pb[2]! - pa[2]!];
        const e2 = [pc[0]! - pa[0]!, pc[1]! - pa[1]!, pc[2]! - pa[2]!];
        const face = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
        const n = [s.normals[a * 3]! + s.normals[b * 3]! + s.normals[c * 3]!, s.normals[a * 3 + 1]! + s.normals[b * 3 + 1]! + s.normals[c * 3 + 1]!, s.normals[a * 3 + 2]! + s.normals[b * 3 + 2]! + s.normals[c * 3 + 2]!];
        expect(face[0]! * n[0]! + face[1]! * n[1]! + face[2]! * n[2]!).toBeGreaterThan(0);
      }
    });
  });

  it('no ribbon reaches another gift', () => {
    const flats = flatsOf(gifts);
    gifts.forEach((g, i) => {
      const s = ribbonShape(g, i, 0, foot);
      for (let c = 0; c < s.positions.length / 3; c += 1) {
        flats.forEach((f, j) => {
          if (j !== i) expect(outsideFlat(f, s.positions[c * 3]!, s.positions[c * 3 + 2]!)).toBeGreaterThan(2 * R.proud);
        });
      }
    });
  });

  it('is one material under the tree\'s light, with every number its rule reads', () => {
    const light = trimLight(tree);
    const material = ribbonMaterial(light, '#B3121E');
    for (const name of ['uRibbon', 'uSatin', 'uSatinLie', 'uSatinWide', 'uSatinCamber', 'uRibbonLow', 'uLevel', 'uToTree']) {
      expect(material.uniforms[name], `the ribbon's material has no ${name}`).toBeDefined();
      expect(material.fragmentShader).toContain(name);
    }
    for (const name of /uniform \w+ (\w+)/g[Symbol.matchAll](material.fragmentShader)) expect(material.uniforms[name[1]!], `the ribbon's material has no ${name[1]}`).toBeDefined();
    expect(material.fragmentShader).toContain('trimSheen(');
    // The satin's sheen: narrow across the threads too, and the room's and the bulbs' light given back one-sided,
    // what comes from the way the threads throw the eye's line less what comes from the way against it.
    expect(R.across).toBeGreaterThan(0);
    expect(R.wide).toBeGreaterThan(0);
    expect(R.body).toBeLessThan(R.wide);
    expect(material.fragmentShader).toContain('- trimRoom(vWorld, -toward) - trimBulbs(vWorld, -toward)');
    // Decision (838), point 4: a band on a box's side is no flat dark band. It gives back more of a plain light
    // (0.6 where 0.3 stood, and 1.5 of the one-sided light where 1.1 stood), and it stands a little round from
    // edge to edge, by half of its own facing at the woven edge, so a soft light runs along its length.
    expect([R.body, R.wide, R.camber]).toEqual([0.6, 1.5, 0.5]);
    expect(material.uniforms.uSatinCamber!.value).toBe(R.camber);
    expect(material.fragmentShader).toContain('uSatinCamber * clamp(vBand.x / vBand.z, -1.0, 1.0)) * aside');
    // The streaks are told by the place across and along the band alone. Told by the band's width too, they broke
    // into dots where a bow's loop widens from its knot.
    expect(material.fragmentShader).toContain('noise2(vec2(vBand.x / uSatinLie.z, vBand.y / uSatinLie.w))');
    expect(material.fragmentShader).not.toContain('9173');
    material.dispose();
    light.dispose();
  });
});

describe('the bow of the gifts', () => {
  const B = G.bow;

  it('is the same bow twice, to the byte, at each of the three shapes', () => {
    for (const level of [0, 1, 2] as const) {
      gifts.forEach((g, i) => {
        const a = bowShape(g, i, level, foot);
        const b = bowShape(g, i, level, foot);
        expect([sum(a.positions), sum(a.normals), sum(a.threads), sum(a.band), sum(a.index)]).toEqual([sum(b.positions), sum(b.normals), sum(b.threads), sum(b.band), sum(b.index)]);
      });
    }
  });

  it('has the triangles its shapes say: the bow as it was four loops, two tails and a knot; the broad bow more at the first shape alone', () => {
    // The broad bow is the bow of every page since the lead's decision (751), point 3: 784 triangles at the first
    // shape where the bow as it was has 280, and the same 144 and 80 at the second and third (its own rule is told
    // in tests/trim-bows.test.ts). A hand shows the bow as it was, and its count is the old rule's.
    expect([0, 1, 2].map((level) => bowShape(gifts[0]!, 0, level as 0 | 1 | 2, foot).triangles)).toEqual([784, 144, 80]);
    setBowsBroad(false);
    try {
      for (const level of [0, 1, 2] as const) {
        const S = G.shapes[level];
        expect(bowShape(gifts[0]!, 0, level, foot).triangles).toBe(2 * (4 * S.loop + 2 * S.tail + S.knot));
      }
      expect(bowShape(gifts[0]!, 0, 0, foot).triangles).toBe(280);
      expect(bowShape(gifts[0]!, 0, 1, foot).triangles).toBe(144);
      expect(bowShape(gifts[0]!, 0, 2, foot).triangles).toBe(80);
    } finally {
      setBowsBroad(null);
    }
  });

  it('is no two gifts alike, inside its rule, and a gift keeps its bow when gifts are added', () => {
    const bows = gifts.map((g, i) => bowOf(g, i));
    expect(new Set(bows.map((b) => JSON.stringify(b))).size).toBe(gifts.length);
    bows.forEach((b, i) => {
      expect(b.loop).toBeGreaterThan(0.02);
      expect(b.loop).toBeLessThanOrEqual(B.span[1]);
      for (const r of b.rise) {
        expect(r).toBeGreaterThanOrEqual(B.rise[0]);
        expect(r).toBeLessThanOrEqual(B.rise[1]);
      }
      for (const t of b.tails) expect(t).toBeLessThanOrEqual(B.tails[1] * b.loop);
      const long = gifts[i]!.width >= gifts[i]!.depth ? 0 : Math.PI / 2;
      expect(Math.abs(b.turn - long)).toBeLessThanOrEqual(B.turn);
    });
    const fewer = packGifts(tree, baseEdge(baseProfile('Linen Skirt', tree)), 3, 20261210);
    fewer.forEach((g, i) => expect(JSON.stringify(bowOf(g, i))).toBe(JSON.stringify(bows[i])));
  });

  it('stands over the flat of its own box\'s top, on the ribbon, and no higher than BOW_RISE over the gift', () => {
    expect(BOW_RISE).toBeGreaterThan(0.02);
    expect(BOW_RISE).toBeLessThan(0.08);
    for (const level of [0, 1, 2] as const) {
      gifts.forEach((g, i) => {
        const s = bowShape(g, i, level, foot);
        const cos = Math.cos(g.turn);
        const sin = Math.sin(g.turn);
        let highest = 0;
        for (let c = 0; c < s.positions.length / 3; c += 1) {
          const dx = s.positions[c * 3]! - g.x;
          const dz = s.positions[c * 3 + 2]! - g.z;
          const x = dx * cos - dz * sin;
          const z = dx * sin + dz * cos;
          const y = s.positions[c * 3 + 1]!;
          expect(Math.abs(x)).toBeLessThanOrEqual(g.width / 2 + 1e-6);
          expect(Math.abs(z)).toBeLessThanOrEqual(g.depth / 2 + 1e-6);
          expect(y).toBeGreaterThanOrEqual(g.height + 2 * G.ribbon.proud - 1e-6);
          expect(y).toBeLessThanOrEqual(g.height + BOW_RISE + 1e-6);
          highest = Math.max(highest, y - g.height);
        }
        // A bow that stands up: its loops rise well over the knot.
        expect(highest).toBeGreaterThan(0.012);
      });
    }
  });

  it('faces the way its corners turn, with unit faces and threads at a right angle to them', () => {
    gifts.forEach((g, i) => {
      const s = bowShape(g, i, 0, foot);
      for (let c = 0; c < s.normals.length / 3; c += 1) {
        const n = [s.normals[c * 3]!, s.normals[c * 3 + 1]!, s.normals[c * 3 + 2]!];
        const t = [s.threads[c * 3]!, s.threads[c * 3 + 1]!, s.threads[c * 3 + 2]!];
        expect(Math.hypot(...n)).toBeCloseTo(1, 5);
        expect(Math.hypot(...t)).toBeCloseTo(1, 5);
        expect(n[0]! * t[0]! + n[1]! * t[1]! + n[2]! * t[2]!).toBeCloseTo(0, 5);
        expect(s.band[c * 4 + 2]!).toBeGreaterThan(0);
        expect(Math.abs(s.band[c * 4]!)).toBeLessThanOrEqual(s.band[c * 4 + 2]! + 1e-7);
      }
      let turned = 0;
      let faces = 0;
      for (let k = 0; k < s.index.length; k += 3) {
        const [a, b, c] = [s.index[k]!, s.index[k + 1]!, s.index[k + 2]!];
        const p = (q: number): number[] => [s.positions[q * 3]!, s.positions[q * 3 + 1]!, s.positions[q * 3 + 2]!];
        const [pa, pb, pc] = [p(a), p(b), p(c)];
        const e1 = [pb[0]! - pa[0]!, pb[1]! - pa[1]!, pb[2]! - pa[2]!];
        const e2 = [pc[0]! - pa[0]!, pc[1]! - pa[1]!, pc[2]! - pa[2]!];
        const face = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
        const size = Math.hypot(...face);
        if (size < 1e-12) continue;
        const n = [s.normals[a * 3]! + s.normals[b * 3]! + s.normals[c * 3]!, s.normals[a * 3 + 1]! + s.normals[b * 3 + 1]! + s.normals[c * 3 + 1]!, s.normals[a * 3 + 2]! + s.normals[b * 3 + 2]! + s.normals[c * 3 + 2]!];
        faces += 1;
        if (face[0]! * n[0]! + face[1]! * n[1]! + face[2]! * n[2]! > 0) turned += 1;
      }
      expect(turned).toBe(faces);
    });
  });
});

describe("the gifts' shade on the room's floor", () => {
  const rim = trimSettings.skirt.reach;
  const C = trimSettings.contact;

  it('is the same sheet twice, to the byte', () => {
    const a = floorShadeShape(gifts, rim);
    const b = floorShadeShape(gifts, rim);
    for (const key of ['positions', 'box', 'depth', 'gone', 'index'] as const) expect(sum(a[key])).toBe(sum(b[key]));
  });

  it('has a patch of two triangles for each gift that reaches past the rim, and for every gift where no cloth lies', () => {
    const past = gifts.map((g, i) => (Math.hypot(g.x, g.z) + Math.hypot(g.width / 2 + floorShadeReach(g), g.depth / 2 + floorShadeReach(g)) > rim ? i : -1)).filter((i) => i >= 0);
    const sheet = floorShadeShape(gifts, rim);
    expect(sheet.shaded).toEqual(past);
    expect(sheet.triangles).toBe(2 * past.length);
    expect(floorShadeShape(gifts, null).triangles).toBe(2 * gifts.length);
    // A cloth wide enough for every patch needs no sheet at all.
    expect(floorShadeShape(gifts, 10).triangles).toBe(0);
    expect(floorShadeShape([], rim).triangles).toBe(0);
  });

  it('lies a hair over the floor and under the cloth, facing up, round its own gift', () => {
    const sheet = floorShadeShape(gifts, null);
    expect(trimSettings.floor.lift).toBeGreaterThan(0);
    expect(trimSettings.floor.lift).toBeLessThan(trimSettings.skirt.thick);
    const flats = flatsOf(gifts);
    const at = (c: number): [number, number, number] => [sheet.positions[c * 3]!, sheet.positions[c * 3 + 1]!, sheet.positions[c * 3 + 2]!];
    for (let t = 0; t < sheet.index.length; t += 3) {
      const [a, b, c] = [at(sheet.index[t]!), at(sheet.index[t + 1]!), at(sheet.index[t + 2]!)];
      expect((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), 'a triangle of the sheet faces down').toBeGreaterThan(0);
    }
    gifts.forEach((g, k) => {
      for (let c = 0; c < 4; c += 1) {
        const p = at(k * 4 + c);
        expect(p[1]).toBe(Math.fround(trimSettings.floor.lift));
        // Each corner is the patch's reach past its gift's corner, by the rule the cloth reads a footprint with.
        expect(outsideFlat(flats[k]!, p[0], p[2])).toBeCloseTo(Math.SQRT2 * floorShadeReach(g), 5);
        expect(Math.abs(sheet.box[(k * 4 + c) * 4]!)).toBeCloseTo(g.width / 2 + floorShadeReach(g), 6);
        expect(Math.abs(sheet.box[(k * 4 + c) * 4 + 1]!)).toBeCloseTo(g.depth / 2 + floorShadeReach(g), 6);
      }
    });
  });

  it('is as deep at a box\'s side as the shade on the cloth, never brightens the floor, and is gone at the patch\'s edge', () => {
    for (const g of gifts) {
      const out = floorShadeReach(g);
      expect(floorShadeAt(g.width / 2, 0, g)).toBeCloseTo((1 - C.close) * (1 - C.far) * trimSettings.floor.share + 1 - trimSettings.floor.share, 6);
      expect(floorShadeAt(g.width / 2 + out, 0, g)).toBe(1);
      expect(floorShadeAt(0, g.depth / 2 + out, g)).toBe(1);
      let last = 0;
      for (let i = 0; i <= 200; i += 1) {
        const left = floorShadeAt(g.width / 2 + (out * i) / 200, 0, g);
        expect(left).toBeLessThanOrEqual(1);
        expect(left, 'the shade grows again further from the box').toBeGreaterThanOrEqual(last - 1e-9);
        last = left;
      }
      // Half way out it is still the cloth's own rule, so cloth and floor meet without a step.
      const half = 0.25 * out;
      expect(floorShadeAt(g.width / 2 + half, 0, g)).toBeCloseTo((1 - C.close * Math.exp(-half / C.closeReach)) * (1 - C.far * Math.exp(-half / (C.farReach * g.height))), 6);
    }
  });

  it('darkens what is drawn under it and writes no depth', () => {
    const m = floorShadeMaterial();
    expect(m.depthWrite).toBe(false);
    expect(m.transparent).toBe(true);
    expect(m.blending).toBe(THREE.CustomBlending);
    expect([m.blendSrc, m.blendDst]).toEqual([THREE.DstColorFactor, THREE.ZeroFactor]);
    // Each corner carries the numbers of the shade it draws: a gift's are the cloth's own.
    const sheet = floorShadeShape(gifts, null);
    expect(Array.from(sheet.depth.slice(0, 4))).toEqual([C.close, C.closeReach, C.far, C.farReach * gifts[0]!.height].map(Math.fround));
    m.dispose();
  });

  it('has a band along the cloth\'s own edge: under it, past it, facing up, the same twice', () => {
    const R = trimSettings.floor.rim;
    const rule = skirtRule(baseProfile('Linen Skirt', tree), gifts);
    const band = rimShadeShape(rule);
    const again = rimShadeShape(rule);
    for (const key of ['positions', 'box', 'depth', 'gone', 'index'] as const) expect(sum(band[key])).toBe(sum(again[key]));
    expect(band.triangles).toBe(2 * R.spokes);
    for (let j = 0; j < R.spokes; j += 1) {
      const angle = (j / R.spokes) * 2 * Math.PI;
      const rim = rimAt(rule, angle);
      const inner = Math.hypot(band.positions[j * 6]!, band.positions[j * 6 + 2]!);
      const outer = Math.hypot(band.positions[j * 6 + 3]!, band.positions[j * 6 + 5]!);
      expect(inner).toBeCloseTo(rim - R.under, 5);
      expect(outer).toBeCloseTo(rim + R.out, 5);
      // The same angle as the cloth's own corners: sine to x, cosine to z.
      expect(band.positions[j * 6 + 3]!).toBeCloseTo(Math.sin(angle) * (rim + R.out), 5);
      expect(band.positions[j * 6 + 1]!).toBe(Math.fround(trimSettings.floor.lift));
    }
    const at = (c: number): [number, number] => [band.positions[c * 3]!, band.positions[c * 3 + 2]!];
    for (let t = 0; t < band.index.length; t += 3) {
      const [a, b, c] = [at(band.index[t]!), at(band.index[t + 1]!), at(band.index[t + 2]!)];
      expect((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]), 'a triangle of the band faces down').toBeGreaterThan(0);
    }
    // Deepest at the edge, never brighter than the floor, gone before the band ends.
    expect(rimShadeAt(0)).toBeCloseTo(1 - R.deep * trimSettings.floor.share, 6);
    expect(rimShadeAt(-0.005)).toBe(rimShadeAt(0));
    expect(rimShadeAt(R.out)).toBe(1);
    expect(R.out).toBeGreaterThan(4 * R.reach);
    // Joined with the gifts' patches it is one sheet: the band's corners first, the patches named after them.
    const patches = floorShadeShape(gifts, trimSettings.skirt.reach);
    const both = joinFloorShade(band, patches);
    expect(both.triangles).toBe(band.triangles + patches.triangles);
    expect(both.index[band.index.length]).toBe(patches.index[0]! + band.positions.length / 3);
    expect(Math.max(...both.index)).toBe(both.positions.length / 3 - 1);
  });
});
