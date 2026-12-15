// The gold star's shape (src/world/trim/starShape.ts): row 74's measures at Medium, the same bytes twice, every
// face looking out, the soft edges' numbers where the metal's rule reads them, and the sleeve where S1e has it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { trimLight } from '../src/world/trim/light';
import { groupMean, ringMean, starMetal } from '../src/world/trim/starMetal';
import { starOf, starShape } from '../src/world/trim/starShape';
import { trimSettings } from '../src/world/trim/trimSettings';

const S = trimSettings.star;
const SIZES = ['Small', 'Medium', 'Large'] as const;
const LEVELS = [0, 1, 2] as const;

function sum(a: Float32Array | Uint32Array): number {
  let h = 2166136261;
  const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  for (let i = 0; i < bytes.length; i += 1) h = Math.imul(h ^ bytes[i]!, 16777619) >>> 0;
  return h;
}

describe('the gold star\'s measures', () => {
  it('are row 74\'s at Medium: 0.27 m tall, 0.284 across, 0.081 deep', () => {
    const m = starOf('Medium');
    expect(m.tall).toBe(0.27);
    expect(m.width).toBeCloseTo(0.284, 3);
    expect(m.depth).toBeCloseTo(0.081, 6);
    expect(starOf('no such size')).toEqual(m);
  });

  it('are one star at three sizes: every length in the same share of the height', () => {
    expect(SIZES.map((s) => starOf(s).tall)).toEqual([0.2, 0.27, 0.355]);
    const m = starOf('Medium');
    for (const size of SIZES) {
      const q = starOf(size);
      const k = q.tall / m.tall;
      for (const key of ['radius', 'inner', 'halfDeep', 'halfSeam', 'sleeveFoot', 'sleeveTop', 'sleeveFootRadius', 'sleeveTopRadius', 'centre', 'top', 'width', 'depth'] as const) {
        expect(q[key], `${key} at ${size}`).toBeCloseTo(m[key] * k, 9);
      }
    }
  });

  it('stand as S1e\'s star does: the sleeve\'s foot under the leader\'s tip and under the lowest tips, its top hidden in the star', () => {
    for (const size of SIZES) {
      const m = starOf(size);
      const lowestTips = m.top - m.tall;
      expect(m.sleeveFoot).toBeLessThan(0);
      expect(m.sleeveFoot, 'the sleeve does not show under the star\'s lowest tips').toBeLessThan(lowestTips);
      expect(m.sleeveTop).toBeGreaterThan(0);
      // The lowest valley lies straight under the middle; the sleeve's top stands past it, inside the star.
      const valley = m.centre - m.inner;
      expect(m.sleeveTop).toBeGreaterThan(valley);
      expect(m.sleeveTop).toBeLessThan(m.centre);
      // There the star is deeper, front to back, than the sleeve is wide: the sleeve's open top is not seen.
      const halfDeepThere = m.halfSeam + ((m.halfDeep - m.halfSeam) * (m.sleeveTop - valley)) / m.inner;
      expect(halfDeepThere).toBeGreaterThan(m.sleeveTopRadius);
      expect(m.sleeveFootRadius).toBeGreaterThan(m.sleeveTopRadius);
      expect(m.sleeveFootRadius * S.sleeve.lipWide).toBeLessThan(m.halfDeep);
    }
  });
});

describe('the gold star\'s shape', () => {
  it('is the same star twice, to the byte, at each size and shape', () => {
    for (const size of SIZES) {
      for (const level of LEVELS) {
        const a = starShape(size, level);
        const b = starShape(size, level);
        for (const key of ['positions', 'normals', 'ridge', 'valley', 'rim', 'brush', 'piece', 'index'] as const) expect(sum(a[key])).toBe(sum(b[key]));
      }
    }
  });

  it('has the triangles its shapes say: twenty faces, the seam, and the sleeve\'s sides', () => {
    for (const level of LEVELS) expect(starShape('Medium', level).triangles).toBe(20 + 20 + 4 * S.sides[level]);
    expect(starShape('Medium', 0).triangles).toBe(136);
    expect(starShape('Medium', 2).triangles).toBe(72);
  });

  it('lies inside its measures, and every triangle looks out the way its corners say', () => {
    for (const size of SIZES) {
      const m = starOf(size);
      const s = starShape(size, 0);
      const at = (c: number): [number, number, number] => [s.positions[c * 3]!, s.positions[c * 3 + 1]!, s.positions[c * 3 + 2]!];
      let low = Infinity;
      let high = -Infinity;
      for (let c = 0; c < s.positions.length / 3; c += 1) {
        const p = at(c);
        expect(Math.abs(p[0])).toBeLessThanOrEqual(m.width / 2 + 1e-6);
        expect(Math.abs(p[2])).toBeLessThanOrEqual(m.depth / 2 + 1e-6);
        low = Math.min(low, p[1]);
        high = Math.max(high, p[1]);
        const n = Math.hypot(s.normals[c * 3]!, s.normals[c * 3 + 1]!, s.normals[c * 3 + 2]!);
        expect(n).toBeCloseTo(1, 5);
        expect(Math.hypot(s.brush[c * 3]!, s.brush[c * 3 + 1]!, s.brush[c * 3 + 2]!)).toBeCloseTo(1, 5);
      }
      expect(low).toBeCloseTo(m.sleeveFoot, 6);
      expect(high).toBeCloseTo(m.top, 6);
      for (let t = 0; t < s.index.length; t += 3) {
        const [a, b, c] = [at(s.index[t]!), at(s.index[t + 1]!), at(s.index[t + 2]!)];
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const face = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
        const i = s.index[t]! * 3;
        const along = face[0]! * s.normals[i]! + face[1]! * s.normals[i + 1]! + face[2]! * s.normals[i + 2]!;
        expect(along, `triangle ${t / 3} is named the wrong way round`).toBeGreaterThan(0);
        // Out from the line the piece stands round: the star's middle for the star, the leader's line for the sleeve.
        const mid = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
        const sleeve = s.piece[s.index[t]!] === 1;
        const out = sleeve ? mid[0]! * s.normals[i]! + mid[2]! * s.normals[i + 2]! : mid[0]! * s.normals[i]! + (mid[1]! - m.centre) * s.normals[i + 1]! + mid[2]! * s.normals[i + 2]!;
        expect(out, `triangle ${t / 3} looks inward`).toBeGreaterThan(0);
      }
    }
  });

  it('carries the soft edges\' numbers: nothing at the edge itself, the same turn on both faces of a ridge', () => {
    const m = starOf('Medium');
    const s = starShape('Medium', 0);
    // The first sixty corners are the twenty faces: the middle, then the two outline corners of each.
    for (let f = 0; f < 20; f += 1) {
      const k = f % 10;
      const tipFirst = k % 2 === 0;
      const [apex, a, b] = [f * 3, f * 3 + 1, f * 3 + 2];
      const tip = tipFirst ? a : b;
      const low = tipFirst ? b : a;
      expect(s.ridge[apex * 4 + 3]).toBe(0);
      expect(s.ridge[tip * 4 + 3]).toBeCloseTo(0, 6);
      expect(s.ridge[low * 4 + 3]).toBeGreaterThan(0.01);
      expect(s.valley[apex * 4 + 3]).toBe(0);
      expect(s.valley[low * 4 + 3]).toBeCloseTo(0, 6);
      expect(s.valley[tip * 4 + 3]).toBeGreaterThan(0.01);
      expect(s.rim[a * 4 + 3]).toBeCloseTo(0, 6);
      expect(s.rim[b * 4 + 3]).toBeCloseTo(0, 6);
      expect(s.rim[apex * 4 + 3]).toBeGreaterThan(0.01);
      // A tip lies one radius from the middle, a valley its share of that.
      expect(Math.hypot(s.positions[tip * 3]!, s.positions[tip * 3 + 1]! - m.centre)).toBeCloseTo(m.radius, 6);
      expect(Math.hypot(s.positions[low * 3]!, s.positions[low * 3 + 1]! - m.centre)).toBeCloseTo(m.inner, 6);
      // The face over the ridge is the neighbour that shares the tip: both carry one and the same turn there.
      const other = (f - k) + ((tipFirst ? k + 9 : k + 1) % 10);
      for (let i = 0; i < 3; i += 1) {
        expect(s.ridge[apex * 4 + i]).toBeCloseTo(s.ridge[other * 3 * 4 + i]!, 6);
      }
      // A ridge stands out and a valley lies in: the turn at the ridge leans away from the face's middle less than the face does toward the front.
      const front = f < 10 ? 1 : -1;
      expect(s.ridge[apex * 4 + 2]! * front).toBeGreaterThan(0);
      expect(s.rim[apex * 4 + 2]).toBe(0);
    }
    // No soft edge on the seam or the sleeve.
    for (let c = 60; c < s.positions.length / 3; c += 1) {
      expect(s.ridge[c * 4 + 3]).toBe(1);
      expect(s.valley[c * 4 + 3]).toBe(1);
      expect(s.rim[c * 4 + 3]).toBe(1);
    }
  });
});

describe('the gold star\'s brushed lines', () => {
  it('are laid in the star\'s own space: across the brushing a corner lies as far as it lies from its ridge', () => {
    // The metal's rule lays a line by `position . (normal x brush)` (vAt in src/world/trim/starMetal.ts). On every
    // face that is the distance from the ridge, to a face's own constant: so the lines run along the ridge, and no
    // turn of the tree is in it (decision (139), point 6).
    for (const size of SIZES) {
      const s = starShape(size, 0);
      for (let f = 0; f < 20; f += 1) {
        const corners = [f * 3, f * 3 + 1, f * 3 + 2];
        const across = corners.map((c) => {
          const [nx, ny, nz] = [s.normals[c * 3]!, s.normals[c * 3 + 1]!, s.normals[c * 3 + 2]!];
          const [bx, by, bz] = [s.brush[c * 3]!, s.brush[c * 3 + 1]!, s.brush[c * 3 + 2]!];
          expect(Math.hypot(bx, by, bz)).toBeCloseTo(1, 6);
          expect(nx * bx + ny * by + nz * bz).toBeCloseTo(0, 6);
          const way = [ny * bz - nz * by, nz * bx - nx * bz, nx * by - ny * bx];
          return s.positions[c * 3]! * way[0]! + s.positions[c * 3 + 1]! * way[1]! + s.positions[c * 3 + 2]! * way[2]!;
        });
        for (let k = 0; k < 3; k += 1) expect(Math.abs(across[k]! - across[0]!)).toBeCloseTo(s.ridge[corners[k]! * 4 + 3]!, 6);
      }
    }
  });

  it('read no brushing that was turned with the tree', () => {
    const text = readFileSync(new URL('../src/world/trim/starMetal.ts', import.meta.url), 'utf8');
    const line = (name: string): string => text.split('\n').find((l) => l.trimStart().startsWith(`float ${name} =`)) ?? '';
    expect(line('lines')).toContain('vAt.y');
    expect(line('lean')).toContain('vAt.x');
    for (const name of ['lines', 'lean']) expect(line(name)).not.toContain('vBrush');
    expect(text).toContain('vAt = vec2(dot(position, brush), dot(position, cross(normal, brush)));');
  });
});

// Variant 3 of the star's metal, chosen by decision (168): faces that differ one from the next by the lamp each
// mirrors, no blue from the window's lamp in the lacquer, holes each with its own place, size and light. Its
// numbers are fitted by tries on the pictures (the display is no plain curve), so they are pinned here as they
// were shown. Drawing 1 of the glowing faces (decision (168), point 5, kept by its lines with decision (177)'s
// floor) moved `glow.faces`, `punch.points`, `reach` and `takes`, and added `dim`, `halo` and the far groups.
describe('the gold star\'s metal as variant 3', () => {
  const text = readFileSync(new URL('../src/world/trim/starMetal.ts', import.meta.url), 'utf8');
  const made = (): { u: Record<string, { value: any }>; free: () => void } => {
    const light = trimLight({ lowest: 0.32 });
    const metal = starMetal(light, 0.27, starOf('Medium').centre);
    return { u: metal.material.uniforms as Record<string, { value: any }>, free: () => { metal.free(); light.dispose(); } };
  };

  it('has the numbers that were shown', () => {
    expect(S.metal).toEqual({ colour: [0.6, 0.46, 0.28], along: 0.09, across: 0.34, satin: 0.16, mirror: 0.38, split: 0.65, side: 7, sideTight: 6, floor: 4.8, lamps: 2.6, coat: 0.35, coatCool: 0, bulbs: 0.9, edge: 0.35, sleeveDark: 0.8, lines: 0.22, linesIn: 120, share: 0.36, far: 0.5, shade: [0.35, 0.12] });
    expect(S.punch).toEqual({ rows: 50, size: 0.2, shake: 0.16, sizes: 0.5, press: 0.2, clear: 0.25, dark: 0.75, points: 0.68, spill: 1, reach: 0.5, takes: [0.65, 0.85], between: 0.7, dim: 0.2, halo: 0.8, groups: 3, groupWide: 0.35, grouped: 1, vary: 0.6, fall: 0.6, told: [0.25, 0.5] });
    expect(S.glow).toEqual({ colour: [1.0, 0.5, 0.17], faces: 0.1, kept: 0.08, tint: 1, even: 0.01, ridges: 0.07, from: [-0.5, -0.65, 0.57], turned: [0.7, 0.92], over: 1, burn: { ridges: 1.2, wide: 1.8, core: 1.0, reach: 0.12, white: 0.45 } });
  });

  it('hands them to the metal\'s rule under the names it reads', () => {
    const { u, free } = made();
    expect(u.uGives!.value.x).toBe(S.metal.mirror);
    expect(u.uSpill!.value.toArray()).toEqual([S.punch.spill, S.punch.reach, ringMean(S.punch.size * (1 - S.punch.sizes / 2), S.punch.reach), S.metal.side]);
    expect(u.uRoomBy!.value.toArray()).toEqual([S.metal.sideTight, S.metal.floor]);
    expect(u.uCool!.value).toBe(S.metal.coatCool);
    expect(u.uTint!.value.toArray()).toEqual([S.punch.takes[0], S.punch.takes[1], S.punch.between]);
    expect(u.uGlowTurn!.value.toArray()).toEqual([S.glow.turned[0], S.glow.turned[1]]);
    expect(u.uHalo!.value.toArray()).toEqual([S.punch.dim, S.punch.halo]);
    expect(u.uFar!.value.toArray()).toEqual([S.punch.groups, S.punch.groupWide, groupMean(S.punch.groupWide), S.punch.grouped]);
    expect(u.uShake!.value.x).toBe(S.punch.shake);
    expect(u.uShake!.value.y).toBe(S.punch.sizes);
    expect(u.uVary!.value.x).toBe(S.punch.vary);
    expect(u.uVary!.value.y).toBe(S.punch.fall);
    // One over a tip's distance from the middle: the star's height is that distance times 1 + cos 36 degrees.
    expect(1 / u.uVary!.value.z).toBeCloseTo(0.27 / (1 + Math.cos(Math.PI / 5)), 12);
    expect(u.uPunch!.value.x).toBeCloseTo(S.punch.rows / 0.27, 9);
    free();
  });

  it('draws the holes under the fade as their true mean: pi size^2 (1 - sizes + sizes^2 / 3) of the metal', () => {
    const { u, free } = made();
    // A hole's radius is size * (1 - sizes * h), h even from 0 to 1: the mean of its area, summed here apart.
    const N = 20000;
    let sum = 0;
    for (let i = 0; i < N; i += 1) {
      const r = S.punch.size * (1 - S.punch.sizes * ((i + 0.5) / N));
      sum += Math.PI * r * r;
    }
    expect(u.uShake!.value.z).toBeCloseTo(sum / N, 9);
    expect(u.uShake!.value.z).toBeCloseTo(0.0733, 4);
    expect(text).toContain('float sized = uPunch.y * (1.0 - uShake.y * hash1(id + 73.0));');
    // The mean stands whole where `grouped` is 1: everywhere but on a glowing face far off (drawing 1's far rule).
    expect(text).toContain('float hole = mix(min(uShake.z * grouped, 1.0), 1.0 - smoothstep(sized - grain, sized + grain, from), told) * clear;');
    expect(text).toContain('float grouped = mix(1.0, ');
    free();
  });

  it('gives each hole its own seed in the star\'s own space, and keeps a shaken hole inside its own step', () => {
    // The seed: the hole's place in the rows and its face. The rows are laid by vAt and the distance from the
    // ridge, the face's number by the corner's own normal: none of them is turned with the tree.
    expect(text).toContain('vec2 at = vec2(vAt.x, vRidge.w) * uPunch.x;');
    expect(text).toContain('vec2 id = vec2(floor(step_) + vFace, row + vFace * 3.0);');
    expect(text).toContain('vFace = floor(dot(normal, vec3(12.9898, 78.233, 37.719)) * 20.0);');
    expect(text).toContain('flat out float vFace;');
    const line = (name: string): string => text.split('\n').find((l) => l.trimStart().startsWith(`${name} =`)) ?? '';
    for (const name of ['vec2 id', 'vec2 cell', 'float sized', 'float one']) {
      expect(line(name), name).not.toBe('');
      for (const turned of ['vBrush', 'vWorld', 'normalMatrix', 'modelMatrix', 'gl_FragCoord']) expect(line(name), name).not.toContain(turned);
    }
    // Every face has its own number: twenty faces, twenty seeds, the same at each size.
    for (const size of SIZES) {
      const s = starShape(size, 0);
      const seeds = new Set<number>();
      for (let f = 0; f < 20; f += 1) {
        const of = [0, 1, 2].map((k) => Math.floor((s.normals[(f * 3 + k) * 3]! * 12.9898 + s.normals[(f * 3 + k) * 3 + 1]! * 78.233 + s.normals[(f * 3 + k) * 3 + 2]! * 37.719) * 20));
        expect(of[1]).toBe(of[0]);
        expect(of[2]).toBe(of[0]);
        seeds.add(of[0]!);
      }
      expect(seeds.size, size).toBe(20);
    }
    // The largest hole, moved the furthest, ends where the step's own edge begins to close (0.4 of a step).
    expect(S.punch.shake + S.punch.size).toBeLessThanOrEqual(0.4);
    expect(text).toContain('float within = 1.0 - smoothstep(0.4, 0.5, max(abs(raw.x), abs(raw.y)));');
  });

  it('gives back in the lacquer none of a lamp that is bluer than red, and the room has one such lamp', () => {
    const { u, free } = made();
    expect(text).toContain('lacquer += lamp * mix(1.0, uCool, step(uLightColour[i].r, uLightColour[i].b));');
    expect(text).toContain('vec3 coat = lacquer * (uGives.y * uCoat.x * uLevel * uTrimShare);');
    const lamps = u.uLightColour!.value as { x: number; y: number; z: number }[];
    const cold = lamps.filter((l) => l.z >= l.x);
    expect(cold.length).toBe(1);
    // What the lacquer keeps of each lamp, by the rule's own line: all of a warm one, coatCool of the cold one.
    const kept = lamps.map((l) => (l.z >= l.x ? S.metal.coatCool : 1));
    expect(kept.filter((k) => k === 1).length).toBe(lamps.length - 1);
    expect(kept.filter((k) => k === 0).length).toBe(1);
    free();
  });

  it('lights the mirrored room toward a lamp on the star\'s faces only, and spills the glow as a tint that takes `dim` of the red', () => {
    expect(text).toContain('room += toward * (upper * uSpill.w * (1.0 - atRim) * (1.0 - vPiece));');
    expect(text).toContain('vec3 room = mix(uSkyDown * uRoomBy.y, uSkyUp, upper) * uGives.x;');
    // Variant 3's tint took no red; drawing 1's takes `dim` of it, less than of the green and the blue, so the
    // metal between the holes goes browner and never bluer or greener than it was.
    expect(text).toContain('vec3 tint = vec3(1.0 - uHalo.x * spilt, 1.0 - uTint.x * spilt, 1.0 - uTint.y * spilt);');
    expect(S.punch.dim).toBeGreaterThanOrEqual(0);
    expect(S.punch.dim).toBeLessThan(Math.min(S.punch.takes[0], S.punch.takes[1]));
    // At a hole's rim the whole of the spill, far from any hole `between` of it; and a tint never under nothing.
    expect(text).toContain('(uTint.z + (1.0 - uTint.z) * ring)');
    expect(S.punch.spill * Math.max(S.punch.takes[0], S.punch.takes[1])).toBeLessThanOrEqual(1);
    expect(S.punch.between).toBeGreaterThan(0);
    expect(S.punch.between).toBeLessThan(1);
  });

  it('means the ring round a hole over the metal of one step', () => {
    expect(ringMean(0.2, 0.2)).toBe(0);
    expect(ringMean(0.3, 0.2)).toBe(0);
    // Summed apart, finer: the ring whole at the rim, eased to nothing at the reach, over the step less the hole.
    const size = S.punch.size * (1 - S.punch.sizes / 2);
    const N = 20000;
    let sum = 0;
    for (let i = 0; i < N; i += 1) {
      const t = (i + 0.5) / N;
      sum += (1 - t * t * (3 - 2 * t)) * (size + t * (S.punch.reach - size));
    }
    const fine = (2 * Math.PI * sum * (S.punch.reach - size)) / N / (1 - Math.PI * size * size);
    expect(ringMean(size, S.punch.reach)).toBeCloseTo(fine, 5);
    expect(ringMean(size, S.punch.reach)).toBeGreaterThan(0);
    expect(ringMean(size, S.punch.reach)).toBeLessThan(1);
  });
  it('draws the metal round a hole of a glowing face toward the hole, never lighter than it, and none with halo 0', () => {
    // A blend toward what the hole shows, by a share that is nothing where `halo` is 0, where the glow is off, on a
    // face turned from the glow and on the sleeve; so with `dim` 0 and `halo` 0 the colour is variant 3's.
    expect(text).toContain('float ringed = uHalo.y * min(uGlow.a, 1.0) * turned * turned * ring * (1.0 - vPiece);');
    expect(text).toContain('colour = vec4(mix(mix(onMetal, inHole, ringed), inHole, hole), 1.0);');
    expect(S.punch.halo).toBeGreaterThanOrEqual(0);
    expect(S.punch.halo).toBeLessThanOrEqual(1);
  });

  it('tells the holes of a glowing face in groups far off, by the holes\' own mean, and not at all where a hole is told', () => {
    // Nothing of it where `grouped` is 0, where a hole is told (1 - told), where a group is under the grain in its
    // turn, with the glow off, or on a face turned from the glow: there the flat mean stands as before.
    expect(text).toContain('float toldFar = (1.0 - told) * (1.0 - smoothstep(uPunchOn.z, uPunchOn.w, grain / uFar.x));');
    expect(text).toContain('float grouped = mix(1.0, (1.0 - smoothstep(0.5 * uFar.y, uFar.y, length(cellFar))) / uFar.z, uFar.w * toldFar * glows * glows * min(uGlow.a, 1.0));');
    expect(text).toContain('float hole = mix(min(uShake.z * grouped, 1.0), 1.0 - smoothstep(sized - grain, sized + grain, from), told) * clear;');
    // A group's point of light, meant over its own step: summed apart, finer.
    const wide = S.punch.groupWide;
    const N = 20000;
    let sum = 0;
    for (let i = 0; i < N; i += 1) {
      const r = ((i + 0.5) / N) * wide;
      const t = Math.min(1, Math.max(0, (r - 0.5 * wide) / (0.5 * wide)));
      sum += (1 - t * t * (3 - 2 * t)) * r;
    }
    expect(groupMean(wide)).toBeCloseTo((2 * Math.PI * sum * wide) / N, 4);
    // A point shaken the farthest toward its step's end is cut there at under a fiftieth of its light, and at its
    // middle the holes are still under whole, so the groups' mean is the holes' mean.
    const atEnd = Math.min(1, Math.max(0, (0.5 - S.punch.shake - 0.5 * wide) / (0.5 * wide)));
    expect(1 - atEnd * atEnd * (3 - 2 * atEnd)).toBeLessThan(0.02);
    const { u, free } = made();
    expect(u.uShake!.value.z / groupMean(wide)).toBeLessThan(1);
    free();
    expect(S.punch.groups).toBeGreaterThan(1);
    expect(S.punch.grouped).toBeGreaterThanOrEqual(0);
    expect(S.punch.grouped).toBeLessThanOrEqual(1);
  });
});

describe('the punch\'s grain (decision (408))', () => {
  it('is never nothing: on the sleeve the pattern\'s two coordinates are the same at every corner, and no smoothstep\'s edges may meet', () => {
    // The pattern is laid by `position . brush` and the distance from the ridge (at, in src/world/trim/starMetal.ts).
    // The sleeve's brush runs round it, so the first is 0 at each of its corners, and the second is one number:
    // their change over a pixel is 0 there, and the hole's edge would ease between sized - 0 and sized + 0.
    for (const size of SIZES) {
      const s = starShape(size, 0);
      let corners = 0;
      let far: number | null = null;
      for (let c = 0; c < s.piece.length; c += 1) {
        if (s.piece[c] !== 1) continue;
        corners += 1;
        const along = s.positions[c * 3]! * s.brush[c * 3]! + s.positions[c * 3 + 1]! * s.brush[c * 3 + 1]! + s.positions[c * 3 + 2]! * s.brush[c * 3 + 2]!;
        expect(Math.abs(along)).toBeLessThan(1e-6);
        far ??= s.ridge[c * 4 + 3]!;
        expect(s.ridge[c * 4 + 3]).toBe(far);
      }
      expect(corners).toBeGreaterThan(0);
    }
    const text = readFileSync(new URL('../src/world/trim/starMetal.ts', import.meta.url), 'utf8');
    expect(text).toContain('float grain = max(max(fwidth(at.x), fwidth(at.y)), 1e-6);');
    // The guard stands before every line that reads the grain, and the two edges that are made of it are these.
    const lines = text.split('\n');
    const guard = lines.findIndex((l) => l.includes('float grain = max(max('));
    lines.forEach((l, k) => { if (/\bgrain\b/.test(l) && !/^\s*\/\//.test(l) && k !== guard && /smoothstep/.test(l)) expect(k).toBeGreaterThan(guard); });
    expect(text).toContain('smoothstep(sized - grain, sized + grain, from)');
    expect(text).toContain('smoothstep(sized, sized + grain, from)');
    // A hole is 0.1 to 0.2 of a step in radius, so the guard is far under it and far over a float's own step there.
    expect(S.punch.size * (1 - S.punch.sizes)).toBeGreaterThan(1e-6 * 1e4);
  });
});
