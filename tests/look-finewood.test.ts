// The look word `finewood` (decisions (629), point 4 (c), and (630), point 3 (c)): a finer grid under the scars of
// the fir's stems and under the grain of its limbs' bark, for the wood seen from near. A trial, off by itself, kept
// under the word all (decision (670), point 3). Held here: with the word off nothing is defined and the drawing
// code a material is given is the
// code it had; with it the fir's needle makes and the limbs are told the grid, the far card and a room's greens
// are not; and the finer grid is drawn only where a cell of it is wide enough in the picture to be seen.
// The lines of the drawing code itself are read here and not run: no browser has drawn them.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildFirShoots, buildFraserTwigs, fineWoodDefines, type FraserTwigs } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';
import { barkFor } from '../src/world/tree/limbs';
import { limbGeometry } from '../src/world/tree/standin';

const F = lookSettings.fraser;
const W = F.fineWood;
const LIGHT = lookSettings.roomLight.living;
const WORDS = ['FINE_WOOD', 'FINE_WOOD_LEAST', 'FINE_WOOD_SCAR', 'FINE_WOOD_GRAIN', 'FINE_WOOD_LONG', 'FINE_WOOD_ROUND'];

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL, 'finewood'] as const) setLook(word, false);
});

interface Told { name: string; defines: Record<string, unknown>; fragment: string }

/** The materials shoots ask a renderer to draw with, by a renderer that draws nothing. */
const drawnOf = (built: FraserTwigs): Told[] => {
  built.mesh.updateMatrixWorld(true);
  const found = new Map<THREE.ShaderMaterial, string>();
  const renderer = {
    info: { autoReset: true },
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(3840, 2160),
    getContextAttributes: () => ({ antialias: false }),
    render: () => undefined,
    renderBufferDirect: (_c: unknown, _s: unknown, _g: unknown, material: THREE.ShaderMaterial, mesh: THREE.Mesh) => {
      found.set(material, mesh.name);
    },
  } as unknown as THREE.WebGLRenderer;
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60);
  camera.position.set(0.4, 1.6, 1.1);
  camera.lookAt(0, 1.5, 0);
  camera.updateMatrixWorld(true);
  built.mesh.onBeforeRender(renderer, new THREE.Scene(), camera, built.mesh.geometry, built.mesh.material as THREE.Material, null as never);
  const list = [...found].map(([m, name]) => ({ name, defines: { ...m.defines }, fragment: m.fragmentShader }));
  built.dispose();
  return list;
};
const fir = (): Told[] => {
  setLook('fraser', true);
  return drawnOf(buildFraserTwigs(growTree('fraser', 6, config.seed), F.modelSeed));
};
const greens = (): Told[] => {
  setLook('fraser', true);
  const list = new Float32Array(40 * TWIG_FLOATS);
  for (let i = 0; i < 40; i += 1) list.set([-0.3 + i * 0.012, 1.5, 0, i % 2 === 0 ? 0.6 : -0.6, -0.2, 0.77, F.shootLength], i * TWIG_FLOATS);
  return drawnOf(buildFirShoots(list)!);
};
const bark = (): { defines: Record<string, unknown>; fragment: string } => {
  const built = barkFor(growTree('fraser', 6, config.seed), LIGHT);
  const found = { defines: { ...built.material.defines }, fragment: built.material.fragmentShader };
  built.dispose();
  return found;
};
const told = (defines: Record<string, unknown>): string[] => Object.keys(defines).filter((k) => k.startsWith('FINE_WOOD'));
/** The lines of a drawing code that stand between `#ifdef FINE_WOOD` and its `#endif`. */
const behind = (code: string): string[] => {
  const lines = code.split('\n');
  const from = lines.findIndex((l) => l.trim() === '#ifdef FINE_WOOD');
  expect(from).toBeGreaterThan(0);
  expect(lines.filter((l) => l.trim() === '#ifdef FINE_WOOD')).toHaveLength(1);
  const to = lines.findIndex((l, i) => i > from && l.trim() === '#endif');
  return lines.slice(from + 1, to);
};

describe('the wood from near stands behind the word finewood', () => {
  it('is a trial word that is off by itself, and the twenty-seventh under the word all (decision (670), point 3)', () => {
    expect(LOOK_TRIALS).toContain('finewood');
    expect(LOOK_KEPT).not.toContain('finewood');
    // The pin was 37; the word nearfill is the thirty-eighth (decision (861), point 7).
    // The pin was 38; restneedle, roundblade and bladegreen are the thirty-ninth to the forty-first (decisions (909), point 4 and (910), point 2).
    // The pin was 41; toplay is the forty-second (decision (931), point 1).
    // The pin was 42; glowlast is the forty-third (decision (940), point 3).
    // The pin was 43; paleline is the forty-fourth (decision (946), point 3).
    // The pin was 51; limbbark is the fifty-second (decision (1047), point 5).
    expect(LOOK_WITH_ALL).toHaveLength(65);
    expect(LOOK_WITH_ALL[26]).toBe('finewood');
    expect(lookAsked(['all'])).toContain('finewood');
    expect(lookAsked(['fraser', 'room', 'lights'])).not.toContain('finewood');
    expect(lookOn('finewood')).toBe(false);
    expect(W).toEqual({ times: 4, least: 2, scar: 0.5, grain: 0.35, long: 6, round: 0.4 });
  });

  it('with the word off nothing is defined, on the fir, on a room\'s greens or on the limbs', () => {
    expect(fineWoodDefines()).toEqual({});
    for (const m of [...fir(), ...greens()]) expect(told(m.defines), m.name).toEqual([]);
    expect(told(bark().defines)).toEqual([]);
  });

  it('every line of the finer grid stands behind the word in the drawing code, and nothing of it outside', () => {
    const stem = fir()[0]!.fragment;
    const limb = bark().fragment;
    for (const code of [stem, limb]) {
      const inside = behind(code);
      expect(inside.length).toBeGreaterThan(2);
      const outside = code.split('\n').filter((l) => !inside.includes(l)).join('\n');
      expect(outside.replace('#ifdef FINE_WOOD', '')).not.toContain('FINE_WOOD');
      // Drawn only where a cell is wide enough to be seen: nothing under `least` screen dots, whole from twice that.
      expect(inside.join('\n')).toContain('smoothstep(float(FINE_WOOD_LEAST), 2.0 * float(FINE_WOOD_LEAST), 1.0 / max(');
      expect(inside.join('\n')).toMatch(/dFdx\(/);
    }
    // The stem: the scars' own grid, times the word's number; the fainter scar never lightens a scar that stands.
    expect(behind(stem).join('\n')).toContain('vec2 fineSkin = vec2(along * 120.0, vNeedle.x * 9.0) * float(FINE_WOOD);');
    expect(behind(stem).join('\n')).toContain('scar = max(scar, float(FINE_WOOD_SCAR) * fineSeen * fineRound * step(0.84, ');
    // The second drawing: a soft round in its cell, not the cell's square; rows half a cell off, closed round the stem.
    expect(behind(stem).join('\n')).toContain('float fineRound = 1.0 - smoothstep(float(FINE_WOOD_ROUND), 0.5, length(fract(fineSkin) - 0.5));');
    expect(behind(stem).join('\n')).toContain('fineSkin.y += 0.5 * mod(floor(fineSkin.x), 2.0);');
    // The scars that stand are rounded in their own cells before the fainter ones are laid under them.
    expect(behind(stem).join('\n')).toContain('scar *= mix(1.0, 1.0 - smoothstep(float(FINE_WOOD_ROUND), 0.5, length(fract(scarSkin) - 0.5)), scarSeen);');
    // Only where a standing scar's own cell is wide enough to be seen as a square: far off the scar is as it was.
    expect(behind(stem).join('\n')).toContain('vec2 scarSkin = vec2(along * 120.0, vNeedle.x * 9.0);');
    expect(behind(stem).join('\n')).toContain('float scarSeen = smoothstep(float(FINE_WOOD_LEAST), 2.0 * float(FINE_WOOD_LEAST), 1.0 / max(max(length(dFdx(scarSkin)), length(dFdy(scarSkin))), 1e-6));');
    expect(behind(stem).join('\n').indexOf('scar *= ')).toBeLessThan(behind(stem).join('\n').indexOf('scar = max(scar, '));
    expect(behind(stem).join('\n')).toContain('mod(floor(fineSkin.y), 9.0 * float(FINE_WOOD))');
    // How wide a cell is in the picture is read before the rows are set off: the setting off is a step, not a slope.
    expect(behind(stem).join('\n').indexOf('float fineSeen')).toBeLessThan(behind(stem).join('\n').indexOf('fineSkin.y += '));
    // The bark: the fine grain's 420 cells a metre, times the word's number, about the middle so the mean holds.
    expect(behind(limb).join('\n')).toContain('float finerCells = 420.0 * float(FINE_WOOD);');
    expect(behind(limb).join('\n')).toContain('float(FINE_WOOD_GRAIN) * finerSeen * (noise(alongGrain * finerCells) - 0.5)');
    // The second drawing: the grain runs along the limb, by the tube's own normal and its change on the screen.
    expect(behind(limb).join('\n')).toContain('vec3 run = cross(vOwnNormal, dot(turnX, turnX) > dot(turnY, turnY) ? turnX : turnY);');
    expect(behind(limb).join('\n')).toContain('vec3 alongGrain = vOwn - run * dot(vOwn, run) * (1.0 - 1.0 / float(FINE_WOOD_LONG));');
  });

  it('with the word the fir\'s needle makes and the limbs are told the grid; the far card and a room\'s greens are not', () => {
    const plain = fir().map((m) => m.fragment);
    const plainBark = bark().fragment;
    setLook('finewood', true);
    const all = { FINE_WOOD: '4.0', FINE_WOOD_LEAST: '2.0', FINE_WOOD_SCAR: '0.500', FINE_WOOD_GRAIN: '0.350', FINE_WOOD_LONG: '6.0', FINE_WOOD_ROUND: '0.400' };
    expect(fineWoodDefines()).toEqual(all);
    const on = fir();
    expect(on.length).toBeGreaterThan(1);
    const cards = on.filter((m) => 'CARD' in m.defines);
    const needles = on.filter((m) => !('CARD' in m.defines));
    expect(cards.length).toBeGreaterThan(0);
    expect(needles.length).toBeGreaterThan(0);
    for (const m of cards) expect(told(m.defines), m.name).toEqual([]);
    for (const m of needles) expect(told(m.defines).sort(), m.name).toEqual([...WORDS].sort());
    for (const m of greens()) expect(told(m.defines), m.name).toEqual([]);
    expect(Object.fromEntries(Object.entries(bark().defines).filter(([k]) => k.startsWith('FINE_WOOD')))).toEqual(all);
    // The code itself is one code, word on or off: the word is told by the defines alone.
    expect(on.map((m) => m.fragment)).toEqual(plain);
    expect(bark().fragment).toBe(plainBark);
  });

  it('a tube\'s normal turns round its axis and never along it, so the grain\'s way is the limb\'s own', () => {
    // What the bark's code leans on: both ends of a side carry one normal, and that normal crossed with its change
    // to the next side is the limb's axis, either way named.
    const tree = growTree('fraser', 6, config.seed);
    const g = limbGeometry(tree);
    const pos = g.getAttribute('position').array as Float32Array;
    const nor = g.getAttribute('normal').array as Float32Array;
    const sides = pos.length / 3 / 2 / tree.limbCount;
    expect(Number.isInteger(sides)).toBe(true);
    expect(sides).toBeGreaterThan(2);
    let read = 0;
    for (let i = 0; i < tree.limbCount; i += Math.max(1, Math.floor(tree.limbCount / 60))) {
      const first = i * sides * 2;
      const at = (v: number, from: Float32Array): THREE.Vector3 => new THREE.Vector3(from[v * 3]!, from[v * 3 + 1]!, from[v * 3 + 2]!);
      const here = at(first, nor);
      expect(at(first + 1, nor).distanceTo(here)).toBeLessThan(1e-6);
      const next = at(first + 2, nor);
      // The middle of the limb's two ends: the mean of each ring.
      const a = new THREE.Vector3();
      const b = new THREE.Vector3();
      for (let s = 0; s < sides; s += 1) {
        a.add(at(first + s * 2, pos));
        b.add(at(first + s * 2 + 1, pos));
      }
      const axis = b.sub(a);
      if (axis.length() < 1e-6) continue;
      axis.normalize();
      // Anywhere on the side the drawn normal is a mean of the two; its change is toward the next side's.
      const drawn = here.clone().lerp(next, 0.3);
      const run = drawn.clone().cross(next.clone().sub(here)).normalize();
      expect(Math.abs(run.dot(axis))).toBeGreaterThan(0.9999);
      // The place drawn in along the axis is the same place whichever way the axis is named.
      const place = at(first, pos);
      const drawnIn = (way: THREE.Vector3): THREE.Vector3 => place.clone().sub(way.clone().multiplyScalar(place.dot(way) * (1 - 1 / W.long)));
      expect(drawnIn(run).distanceTo(drawnIn(run.clone().negate()))).toBeLessThan(1e-9);
      read += 1;
    }
    expect(read).toBeGreaterThan(30);
    g.dispose();
  });

  it('by the numbers: the finer cells are 1.7 to 3.1 screen dots round the stem at the nearest view of 2160 rows, and gone at the first', () => {
    // A stem's cell round it today is 6.88 to 12.4 screen dots at the nearest view of 2160 rows (tools/look-makes.mjs).
    expect(6.88 / W.times).toBeLessThan(W.least);
    expect(12.4 / W.times).toBeGreaterThan(W.least);
    expect(12.4 / W.times).toBeLessThan(2 * W.least);
    // The bark's fine grain: 420 cells a metre, 3477.3 dots a metre at one metre, limbs 0.33 to 1.67 m from the lens.
    const dots = (metres: number): number => 3477.3 / (420 * W.times) / metres;
    expect(dots(0.33)).toBeGreaterThan(2 * W.least);
    expect(dots(1.67)).toBeLessThan(W.least);
    // At the first view (the nearest shoot 4.29 m from the lens) no cell of either finer grid reaches `least`: nothing is drawn.
    expect(dots(4.29)).toBeLessThan(W.least / 2);
    expect((12.4 * 0.33) / 4.29 / W.times).toBeLessThan(W.least / 2);
    // Nor is a standing scar rounded there: its own cell is under `least` at the first view, so the far stem is as it was.
    expect((12.4 * 0.33) / 4.29).toBeLessThan(W.least);
  });
});
