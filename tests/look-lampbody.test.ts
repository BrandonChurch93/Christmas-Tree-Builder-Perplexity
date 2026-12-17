// THE LAMP'S OWN BODY (decisions (924) point 7, (931) point 4 and (946) point 6): the look word `lampbody`, a trial,
// off, outside the word all (lookSettings.lights.lampBody). The bar is the approved L1: clear glass with a filament
// over a moulded socket. Without the word a near micro lamp is a milky pill with a soft white blot, its socket's
// slots are black bars, and a dark glass is near black. With the word, paint alone: the lit bulb is clear glass
// with a fine pale edge, a hot filament, the dome's spot and the stem's legs; the socket's slots are a shade of its
// green and one soft light lies down its side; the dark glass takes the room's light.
// Held here: the word and its numbers; without the word the lamp and its socket are drawn as they were; with the
// word the same shapes, draws and triangles, the lamp's and the near socket's drawings alone changed; a slot is
// a shade and never black; and a bulb that is down or out is never a black disc (decision (809), point 2): by the
// drawing's own numbers its least is no darker than the dark glass was.

import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs, mouldedSocketFragment } from '../src/world/lights/build';
import { MICRO_GLASS_FRAGMENT, MICRO_GLASS_VERTEX, MICRO_LAMP_FRAGMENT, microLampUniforms, microLampVertex, setTexture } from '../src/world/lights/microglass';
import { setColours } from '../src/world/lights/standin';
import { windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

const SEED = config.seed;
const LAMP = 'bulbs near (glass lamps)';
const SOCKET = 'bulb sockets near';

const reset = (): void => {
  for (const word of [...LOOK_TRIALS, ...LOOK_KEPT, 'fraser', 'room', 'lights'] as const) setLook(word, false);
};
afterEach(reset);

interface Shape {
  vertex: string;
  fragment: string;
  uniforms: string[];
}

interface Drawn {
  names: string[];
  draws: number;
  triangles: number;
  shapes: Record<string, Shape>;
  lamp: THREE.ShaderMaterial;
  socket: THREE.ShaderMaterial;
  dispose(): void;
}

/** A strand of glass lamps on the 7.5 ft fir, without the word or with it: every shape it draws and its drawing. */
function drawn(word: boolean): Drawn {
  reset();
  setLook('fraser', true);
  setLook('lights', true);
  setLook('microglass', true);
  setLook('lampbody', word);
  const tree = growTree('fraser', 7.5, SEED);
  const bulbs = buildBulbs(tree, windStrand(tree, 120, SEED), 'micro', setColours('multi', '#ffffff'));
  const meshes: THREE.Mesh[] = [];
  bulbs.mesh.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
  });
  const shapes: Record<string, Shape> = {};
  for (const mesh of meshes) {
    const m = mesh.material as THREE.ShaderMaterial;
    shapes[mesh.name] = { vertex: m.vertexShader, fragment: m.fragmentShader, uniforms: Object.keys(m.uniforms).sort() };
  }
  const named = (name: string): THREE.ShaderMaterial => meshes.find((c) => c.name === name)!.material as THREE.ShaderMaterial;
  return { names: meshes.map((c) => c.name), draws: bulbs.draws, triangles: bulbs.triangles, shapes, lamp: named(LAMP), socket: named(SOCKET), dispose: () => bulbs.dispose() };
}

/** The lines of one text that the other has not. */
function linesMore(text: string, than: string): string[] {
  const had = new Set(than.split('\n'));
  return text.split('\n').filter((line) => !had.has(line));
}

describe('the lamp has a body of its own behind the word lampbody', () => {
  // The pin was forty-four; stipple is the forty-fifth (decision (961), point 3).
  it('is a trial word, off, outside the word all, which keeps its forty-five', () => {
    expect(LOOK_TRIALS).toContain('lampbody');
    expect(LOOK_KEPT).not.toContain('lampbody');
    expect(LOOK_WITH_ALL).not.toContain('lampbody');
    expect(LOOK_WITH_ALL.length).toBe(45);
    expect(lookOn('lampbody')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('lampbody')).toBe(false);
    lookFromAddress('?look=all,lampbody');
    expect(lookOn('lampbody')).toBe(true);
  });

  it('has its numbers', () => {
    expect(lookSettings.lights.lampBody).toEqual({
      wall: 0.18,
      edge: [0.55, 0.92, 1.1, 0.14],
      glow: [0.9, 0.55],
      white: [6, 0.16],
      dome: [0.72, 0.3, 1.4],
      stem: [0.4, 0.72, 0.16, 0.45],
      slot: 0.62,
      rib: 0.2,
      sheen: 1,
      gloss: 14,
      room: [1, 1.5],
      unlit: 0.02,
      unlitStem: 0.05,
      streak: 0.05,
    });
  });

  it('without the word the lamp and its socket are drawn as they were', () => {
    const off = drawn(false);
    expect(off.names).toContain(LAMP);
    expect(off.names).toContain(SOCKET);
    expect(off.lamp.fragmentShader).toBe(MICRO_GLASS_FRAGMENT);
    expect(off.lamp.vertexShader).toContain(MICRO_GLASS_VERTEX.split('void main() {')[0]!.trim());
    expect(off.lamp.vertexShader).not.toContain('vRoom');
    expect(off.lamp.uniforms.uEdge).toBeUndefined();
    expect(off.socket.fragmentShader).not.toContain('uMould');
    expect(off.socket.uniforms.uMould).toBeUndefined();
    off.dispose();
  });

  it('with the word the same shapes, draws and triangles: the lamp and the near socket alone are drawn anew', () => {
    const off = drawn(false);
    const kept = { names: off.names, draws: off.draws, triangles: off.triangles, shapes: off.shapes };
    off.dispose();
    const on = drawn(true);
    expect(on.names).toEqual(kept.names);
    expect([on.draws, on.triangles]).toEqual([kept.draws, kept.triangles]);
    for (const name of on.names) {
      if (name === LAMP || name === SOCKET) continue;
      expect(on.shapes[name], name).toEqual(kept.shapes[name]);
    }
    // The lamp: its own drawing, and the room's light read at its place.
    expect(on.lamp.fragmentShader).toBe(MICRO_LAMP_FRAGMENT);
    expect(on.lamp.fragmentShader).not.toBe(MICRO_GLASS_FRAGMENT);
    expect(on.lamp.vertexShader).toContain('vRoom');
    for (const key of ['uForm', 'uLit', 'uOff', 'uEdge', 'uDome', 'uStem', 'uRoom']) expect(on.lamp.uniforms[key], key).toBeDefined();
    for (const key of kept.shapes[LAMP]!.uniforms) expect(on.lamp.uniforms[key], key).toBeDefined();
    // The socket: its vertex drawing kept, its paint changed in the two named places and no other.
    expect(on.shapes[SOCKET]!.vertex).toBe(kept.shapes[SOCKET]!.vertex);
    expect(on.socket.fragmentShader).toBe(mouldedSocketFragment());
    const gone = linesMore(kept.shapes[SOCKET]!.fragment, on.socket.fragmentShader);
    expect(gone.length).toBe(2);
    expect(gone[0]).toContain('ribbed =');
    expect(gone[1]).toContain('gl_FragColor');
    expect(on.shapes[SOCKET]!.uniforms).toEqual([...kept.shapes[SOCKET]!.uniforms, 'uMould'].sort());
    expect((on.socket.uniforms.uMould!.value as THREE.Vector4).toArray()).toEqual([0.62, 0.2, 1, 14]);
    on.dispose();
  });

  it('the lamp\'s vertex drawing is the glass\'s own with the room\'s light more, and has one main', () => {
    const vertex = microLampVertex('vec3 roomLight(vec3 at, vec3 world) { return vec3(1.0); }');
    expect(vertex.split('void main() {').length).toBe(2);
    expect(vertex).toContain('varying vec3 vRoom');
    expect(linesMore(MICRO_GLASS_VERTEX, vertex).filter((line) => line.trim() !== '')).toEqual([]);
  });

  it('a slot is a shade of the socket\'s green, lighter than the black bar it was, and never black', () => {
    const B = lookSettings.lights.lampBody;
    const was = lookSettings.lights.micro.socket.ribs.dark;
    // The pin of today's bar: 0.8 of the green taken away at a slot's middle.
    expect(was).toBe(0.8);
    expect(B.slot).toBeLessThan(was);
    expect(B.slot).toBeGreaterThan(0.3);
    // At a slot's middle the green keeps this share, with the whole of the ribs' say: never nothing.
    expect(1 - B.slot).toBeGreaterThanOrEqual(0.38);
    expect(B.rib).toBeGreaterThan(0);
    expect(B.sheen).toBeGreaterThan(0);
  });

  it('a bulb that is down or out is never a black disc: by the drawing\'s numbers its least is no darker than the dark glass was', () => {
    const B = lookSettings.lights.lampBody;
    const N = lookSettings.lights.microGlassTrial;
    // The pin of today's dark glass: body 0.03, rim 0.14.
    expect(N.unlit).toEqual([0.03, 0.14]);
    // The room's light on the glass is held at a least; the body and the edge are that least's share at the darkest.
    const leastBody = B.room[1] * B.unlit;
    const leastEdge = B.room[1] * (B.unlit + B.edge[3]);
    expect(leastBody).toBeCloseTo(0.03, 9);
    expect(leastBody).toBeGreaterThanOrEqual(N.unlit[0] - 1e-12);
    expect(leastEdge).toBeGreaterThanOrEqual(N.unlit[0] + N.unlit[1]);
    // The drawing holds that least itself, and gives the dark glass's share as its uniforms.
    expect(MICRO_LAMP_FRAGMENT).toContain('max(vRoom * uRoom.x, vec3(uRoom.y))');
    const uniforms = microLampUniforms(setTexture([new THREE.Color('#ffffff')], 1));
    expect((uniforms.uRoom!.value as THREE.Vector3).toArray().slice(0, 2)).toEqual([1, 1.5]);
    expect((uniforms.uOff!.value as THREE.Vector4).x).toBe(0.02);
    // The stem is seen in the dark glass, pale, by the room's light: clear glass, not a dark pill.
    expect((uniforms.uOff!.value as THREE.Vector4).y).toBe(0.05);
    expect((uniforms.uEdge!.value as THREE.Vector4).w).toBe(0.14);
    // Burning, the dark part is dimmed by seven tenths at most and the light is laid over it: never less.
    expect(MICRO_LAMP_FRAGMENT).toContain('dark * (1.0 - 0.7 * burn) + burning');
  });
});
