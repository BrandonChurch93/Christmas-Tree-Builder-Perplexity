// THE GLOW DRAWN LAST (decision (931), point 5): the look word `glowlast`, a trial that the word all switches on,
// its forty-third (decision (940), point 3; lookSettings.lights.glowLast). The glow about a near lamp is a round card that adds its light. The strand's
// wire is blended in the same pass and writes no depth; drawn after the card it stood over the glow in its own
// outline, and in a near frame the glow ended in a straight line: a square patch. With the word the card is drawn
// after the wire.
// Held here: the word and its number; the fault's two halves (the wire is blended, writes no depth and keeps the
// place 0; so does the card without the word); with the word the card alone moves to a later place, and its
// shapes, draws, triangles, shaders and numbers stay.

import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { setColours } from '../src/world/lights/standin';
import { windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

const SEED = config.seed;

const reset = (): void => {
  for (const word of [...LOOK_TRIALS, ...LOOK_KEPT, 'fraser', 'room', 'lights'] as const) setLook(word, false);
};
afterEach(reset);

interface Drawn {
  names: string[];
  orders: Record<string, number>;
  draws: number;
  triangles: number;
  glow: THREE.ShaderMaterial;
  wire: THREE.ShaderMaterial;
  dispose(): void;
}

/** A strand of glass lamps on the 7.5 ft fir, without the word or with it: every shape it draws and its place in the pass. */
function drawn(word: boolean): Drawn {
  reset();
  setLook('fraser', true);
  setLook('lights', true);
  setLook('microglass', true);
  setLook('glowlast', word);
  const tree = growTree('fraser', 7.5, SEED);
  const bulbs = buildBulbs(tree, windStrand(tree, 120, SEED), 'micro', setColours('multi', '#ffffff'));
  const shapes: THREE.Mesh[] = [];
  bulbs.mesh.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) shapes.push(o as THREE.Mesh);
  });
  const orders: Record<string, number> = {};
  for (const shape of shapes) orders[shape.name] = shape.renderOrder;
  const named = (name: string): THREE.ShaderMaterial => shapes.find((c) => c.name === name)!.material as THREE.ShaderMaterial;
  return { names: shapes.map((c) => c.name), orders, draws: bulbs.draws, triangles: bulbs.triangles, glow: named('bulbs near (glow)'), wire: named('strand wire'), dispose: () => bulbs.dispose() };
}

describe('the glow about a near lamp is drawn after the wire behind the word glowlast', () => {
  // The pin was: off and outside the word all (decision (931), point 5). By decision (940), point 3 the word all
  // switches it on, its forty-third; a page is asked without it by a minus before it.
  it('is a trial word that the word all switches on, the forty-third (decision (940), point 3), left out by its own minus, with its one number', () => {
    expect(LOOK_TRIALS).toContain('glowlast');
    expect(LOOK_KEPT).not.toContain('glowlast');
    expect(LOOK_WITH_ALL.indexOf('glowlast')).toBe(42);
    expect(lookOn('glowlast')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('glowlast')).toBe(true);
    lookFromAddress('?look=all,-glowlast');
    expect(lookOn('glowlast')).toBe(false);
    expect(lookSettings.lights.glowLast).toEqual({ order: 1 });
  });

  it('without the word the wire and the glow share one place in the blended pass: the wire writes no depth and can stand over the glow', () => {
    const off = drawn(false);
    expect(off.wire.transparent).toBe(true);
    expect(off.wire.depthWrite).toBe(false);
    expect(off.glow.transparent).toBe(true);
    expect(off.glow.blending).toBe(THREE.AdditiveBlending);
    expect(off.orders['strand wire']).toBe(0);
    expect(off.orders['bulbs near (glow)']).toBe(0);
    off.dispose();
  });

  it('with the word the glow alone moves to a later place, after the wire and every other shape of the strand', () => {
    const off = drawn(false);
    const kept = { names: off.names, orders: off.orders, draws: off.draws, triangles: off.triangles, vertex: off.glow.vertexShader, fragment: off.glow.fragmentShader, uniforms: Object.keys(off.glow.uniforms).sort() };
    off.dispose();
    const on = drawn(true);
    expect(on.names).toEqual(kept.names);
    expect([on.draws, on.triangles]).toEqual([kept.draws, kept.triangles]);
    for (const name of on.names) {
      if (name === 'bulbs near (glow)') continue;
      expect(on.orders[name], name).toBe(kept.orders[name]);
      expect(on.orders[name], name).toBeLessThan(on.orders['bulbs near (glow)']!);
    }
    expect(on.orders['bulbs near (glow)']).toBe(lookSettings.lights.glowLast.order);
    expect(on.orders['strand wire']).toBe(0);
    // The card itself is as it was: the same drawing, laid on by adding, tested against depth and writing none.
    expect(on.glow.vertexShader).toBe(kept.vertex);
    expect(on.glow.fragmentShader).toBe(kept.fragment);
    expect(Object.keys(on.glow.uniforms).sort()).toEqual(kept.uniforms);
    expect(on.glow.blending).toBe(THREE.AdditiveBlending);
    expect(on.glow.depthWrite).toBe(false);
    expect(on.glow.depthTest).toBe(true);
    on.dispose();
  });

  // THE WATCH (decision (940), point 5): a lamp that stands behind wood or behind a ball stays hidden with the
  // word on. The word moves the card's place in the pass and nothing of its depth.
  it('with the word a lamp behind wood or a ball keeps its glow hidden: the card tests depth, stands behind its own lamp, and wood and balls write depth', () => {
    const on = drawn(true);
    expect(on.glow.depthTest).toBe(true);
    expect(on.glow.depthFunc).toBe(THREE.LessEqualDepth);
    // Behind the lamp's own core, so whatever hides the lamp from the lens hides the card too.
    expect(on.glow.uniforms.uBack!.value).toBeGreaterThan(0);
    expect(on.glow.vertexShader).toContain('core.z -= uBack * scale;');
    on.dispose();
    // The fir's wood and the balls are drawn solid, writing depth, before the blended pass: neither file asks a
    // blended shape or one that writes no depth for what is seen (the one shape that writes none draws no colour).
    const read = (file: string): string => readFileSync(new URL(file, import.meta.url), 'utf8');
    const wood = read('../src/world/tree/limbs.ts');
    expect(wood).not.toMatch(/transparent:\s*true/);
    expect(wood).not.toMatch(/depthWrite:\s*false/);
    expect(wood).not.toMatch(/depthTest:\s*false/);
    const balls = read('../src/world/ornaments/balls.ts');
    expect(balls).not.toMatch(/transparent:\s*true/);
    const unwritten = balls.split('\n').filter((line) => /depthWrite:\s*false/.test(line));
    for (const line of unwritten) expect(line).toContain('colorWrite: false');
  });
});
