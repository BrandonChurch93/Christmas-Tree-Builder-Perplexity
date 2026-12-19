// THE LAMP'S OWN BODY (decisions (924) point 7, (931) point 4 and (946) point 6): the look word `lampbody`, a trial
// the word all switches on, its forty-sixth (decision (969), point 3; lookSettings.lights.lampBody). The bar is the approved L1: clear glass with a filament
// over a moulded socket. Without the word a near micro lamp is a milky pill with a soft white blot, its socket's
// slots are black bars, and a dark glass is near black. With the word, paint alone: the lit bulb is clear glass
// with a fine pale edge, a hot filament, the dome's spot and the stem's legs; the socket's slots are a shade of its
// green and one soft light lies down its side; the dark glass takes the room's light.
// Held here: the word and its numbers; without the word the lamp and its socket are drawn as they were; with the
// word the same shapes, draws and triangles, the lamp's and the near socket's drawings alone changed; a slot is
// a shade and never black; and a bulb that is down or out is never a black disc (decision (809), point 2): by the
// drawing's own numbers its least is no darker than the dark glass was.
// DRAWING TWO (decision (956), point 4, bars (a) to (e)), paint alone again: the inside of the lit glass is lit by
// its filament; the edge is strongest beside the filament and fades toward the dome; one hot filament, the dome a
// soft glow less bright than it; the dark glass's own lines are not touched; the same shapes, draws and triangles.
// The stem's fold and the collar's groove are paint: no shape more.
// DRAWING THREE (decision (965), points 5 and 6): the glass is seen through, blended over what stands behind it,
// at the lamps picked near the lens only; drawn after the wire and before the glow, the lamps picked from the back
// to the front; no draw, no triangle and no copy of the picture more.

import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs, mouldedSocketFragment } from '../src/world/lights/build';
import { farthestFirst } from '../src/world/lights/pick';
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
  order: Record<string, number>;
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
  const order: Record<string, number> = {};
  for (const mesh of meshes) {
    order[mesh.name] = mesh.renderOrder;
    const m = mesh.material as THREE.ShaderMaterial;
    shapes[mesh.name] = { vertex: m.vertexShader, fragment: m.fragmentShader, uniforms: Object.keys(m.uniforms).sort() };
  }
  const named = (name: string): THREE.ShaderMaterial => meshes.find((c) => c.name === name)!.material as THREE.ShaderMaterial;
  return { names: meshes.map((c) => c.name), draws: bulbs.draws, triangles: bulbs.triangles, shapes, lamp: named(LAMP), socket: named(SOCKET), order, dispose: () => bulbs.dispose() };
}

/** The lines of one text that the other has not. */
function linesMore(text: string, than: string): string[] {
  const had = new Set(than.split('\n'));
  return text.split('\n').filter((line) => !had.has(line));
}

describe('the lamp has a body of its own behind the word lampbody', () => {
  // The pin was: off and outside the word all, which kept its forty-five. By decision (969), point 3 the word all
  // switches it on, its forty-sixth; a page is asked without it by a minus before it.
  it('is a trial word that the word all switches on, the forty-sixth (decision (969), point 3), left out by its own minus', () => {
    expect(LOOK_TRIALS).toContain('lampbody');
    expect(LOOK_KEPT).not.toContain('lampbody');
    expect(LOOK_WITH_ALL.indexOf('lampbody')).toBe(45);
    // The pin was 51; limbbark is the fifty-second (decision (1047), point 5). The lamp's body keeps its place, the forty-sixth.
    expect(LOOK_WITH_ALL.length).toBe(61);
    expect(lookOn('lampbody')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('lampbody')).toBe(true);
    lookFromAddress('?look=all,-lampbody');
    expect(lookOn('lampbody')).toBe(false);
    lookFromAddress('?look=lampbody');
    expect(lookOn('lampbody')).toBe(true);
  });

  // Drawing two restates three pins of drawing one, each named old and new: the edge's strength burning 1.1 -> 0.9,
  // the dome [0.72, 0.3, 1.4] -> [0.8, 0.5, 0.7] (higher, wider, half as strong), the stem's strength burning
  // 0.45 -> 0.6. New with it: body, thick, fall, fold, groove. The dark glass's numbers stand as they were.
  // Drawing three restates five pins of drawing two, each named old and new, for the glass is seen through and its
  // own light may not veil what is behind: the wall 0.18 -> 0.06, the body [0.2, 2.6] -> [0.03, 2.6], the glow's
  // width 0.55 -> 0.4, the dome [0.8, 0.5, 0.7] -> [0.8, 0.22, 0.75] (a small spot, not a wash). New with it: see
  // and order. The dark glass's numbers stand as they were.
  it('has its numbers', () => {
    expect(lookSettings.lights.lampBody).toEqual({
      wall: 0.06,
      body: [0.03, 2.6],
      edge: [0.55, 0.92, 0.9, 0.14],
      thick: [0.45, 0.95, 0.45],
      fall: [0.12, 1.6],
      glow: [0.9, 0.4],
      white: [6, 0.16],
      dome: [0.8, 0.22, 0.75],
      fold: [0.72, 0.08, 0.6],
      groove: [0, 0.001, 0.55],
      see: [0.12, 0.45, 0.9, 0.7],
      order: 0.5,
      stem: [0.4, 0.72, 0.16, 0.6],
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
    // Without the word the glass is not blended and keeps its place in the picture's order.
    expect(off.lamp.transparent).toBe(false);
    expect(off.order[LAMP]).toBe(0);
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
    for (const key of ['uForm', 'uLit', 'uOff', 'uEdge', 'uDome', 'uStem', 'uRoom', 'uBody', 'uThick', 'uFold', 'uSee']) expect(on.lamp.uniforms[key], key).toBeDefined();
    for (const key of kept.shapes[LAMP]!.uniforms) expect(on.lamp.uniforms[key], key).toBeDefined();
    // The socket: its vertex drawing kept, its paint changed in the two named places and no other.
    expect(on.shapes[SOCKET]!.vertex).toBe(kept.shapes[SOCKET]!.vertex);
    expect(on.socket.fragmentShader).toBe(mouldedSocketFragment());
    const gone = linesMore(kept.shapes[SOCKET]!.fragment, on.socket.fragmentShader);
    expect(gone.length).toBe(2);
    expect(gone[0]).toContain('ribbed =');
    expect(gone[1]).toContain('gl_FragColor');
    // Drawing two: the groove's shade is one uniform more of the same drawing (the list was the old one and uMould).
    expect(on.shapes[SOCKET]!.uniforms).toEqual([...kept.shapes[SOCKET]!.uniforms, 'uGroove', 'uMould'].sort());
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

  // Restated by drawing three (decision (965), point 6 (a)): drawing two asked the inside's own light to be no less
  // than the wall's (0.2 over 0.18), which made the glass one pale pill. Now the inside is what stands behind the
  // glass, seen through it, and its own light is small: the body 0.03 and the wall 0.06 together under a tenth.
  it('drawing two, bar (a), as drawing three keeps it: the inside of the lit glass has a light of its own, wide about the filament, and small', () => {
    const B = lookSettings.lights.lampBody;
    expect(MICRO_LAMP_FRAGMENT).toContain('level * uBody.x * body');
    expect(MICRO_LAMP_FRAGMENT).toContain('float body = exp(-off * off / (uBody.y * uBody.y));');
    expect(B.body[0]).toBeGreaterThan(0);
    expect(B.body[0] + B.wall).toBeLessThan(0.1);
    // It lies wider than the filament's glow by four times.
    expect(B.body[1]).toBeGreaterThanOrEqual(4 * B.glow[1]);
    const uniforms = microLampUniforms(setTexture([new THREE.Color('#ffffff')], 1));
    expect((uniforms.uBody!.value as THREE.Vector4).toArray()).toEqual([0.03, 2.6, 0.12, 1.6]);
  });

  it('drawing two, bar (b): the edge is strongest beside the filament and fades toward the dome, never one even line', () => {
    const B = lookSettings.lights.lampBody;
    // The line and the thick glass inside it are both held by the fall along the glass, in the lamp's own colour.
    expect(MICRO_LAMP_FRAGMENT).toContain('float fall = mix(uBody.z, 1.0, exp(-far * far / (uBody.w * uBody.w)));');
    // Drawing three: the edge is nearer the lamp's own colour (the pale share was 0.35, is 0.2).
    expect(MICRO_LAMP_FRAGMENT).toContain('mix(hue, pale, 0.2) * level * (uEdge.z * line + uThick.z * thick) * fall');
    expect(MICRO_LAMP_FRAGMENT).toContain('float far = run / wide;');
    // Far from the filament the edge keeps a small share, and never the whole: it is not even.
    expect(B.fall[0]).toBeGreaterThan(0);
    expect(B.fall[0]).toBeLessThanOrEqual(0.25);
    expect(B.fall[1]).toBeGreaterThan(0);
    const uniforms = microLampUniforms(setTexture([new THREE.Color('#ffffff')], 1));
    expect((uniforms.uThick!.value as THREE.Vector3).toArray()).toEqual([0.45, 0.95, 0.45]);
    expect((uniforms.uEdge!.value as THREE.Vector4).z).toBe(0.9);
  });

  it('drawing two, bar (c): one hot filament, and the dome a soft glow less bright than it', () => {
    const B = lookSettings.lights.lampBody;
    // In drawing one the dome's spot was stronger than the filament's glow (1.4 over 0.9) and tight: a second hot point.
    expect(B.dome[2]).toBeLessThan(B.glow[0]);
    expect(B.dome[2]).toBeLessThan(B.white[0] / 4);
    // Restated by drawing three (decision (965), point 6 (c)): drawing two asked a soft wide glow, three times as
    // wide as the filament's white (0.5); through clear glass that was a wash. Now the dome's spot is small:
    // narrower than the filament's glow, and still wider than its white.
    expect(B.dome[1]).toBeLessThan(B.glow[1]);
    expect(B.dome[1]).toBeGreaterThan(B.white[1]);
    // The dome has no white of its own: it is the colour made a little paler, as the body is.
    expect(MICRO_LAMP_FRAGMENT).toContain('mix(hue, pale, 0.3) * level * uDome.z * dome');
    expect(MICRO_LAMP_FRAGMENT.split('uLit.z * white').length).toBe(2);
  });

  it('drawing two, bar (d): the dark glass is drawn by the same lines as in drawing one, and is never brighter than the same bulb lit', () => {
    const B = lookSettings.lights.lampBody;
    const dark = MICRO_LAMP_FRAGMENT.split('\n').filter((line) => line.includes('vec3 dark ='));
    expect(dark).toEqual(['  vec3 dark = mix(hue, vec3(0.55), uClear) * room * (uOff.x + uEdge.w * line) + room * (uOff.z * glint + uDome.w * streak) * keep + room * uOff.y * legs;']);
    // Nothing of drawing two is read by the dark glass.
    for (const word of ['uBody', 'uThick', 'uFold', 'fall', 'fold', 'body']) expect(dark[0], word).not.toContain(word);
    expect([B.room, B.unlit, B.unlitStem, B.streak, B.edge[3]]).toEqual([[1, 1.5], 0.02, 0.05, 0.05, 0.14]);
    // Lit, seven tenths of the dark body at most are taken away and the wall's own light is laid over: at the least
    // of the room's light that is more than was taken.
    expect(B.wall).toBeGreaterThan(0.7 * B.room[1] * B.unlit);
    // Every part of the burning light is added: none is taken away.
    const burning = MICRO_LAMP_FRAGMENT.split('vec3 burning =')[1]!.split(';')[0]!;
    expect(burning).not.toContain('-');
  });

  it('drawing two: the stem\'s fold and the collar\'s groove are paint, and the groove is never black', () => {
    const B = lookSettings.lights.lampBody;
    // The fold is a bow about the filament, on the foot's side of it only.
    expect(MICRO_LAMP_FRAGMENT).toContain('* (1.0 - smoothstep(-0.25, 0.0, far));');
    expect(MICRO_LAMP_FRAGMENT).toContain('(uRoom.z * legs + uFold.z * fold)');
    // The groove: a shade of the socket's green under the collar the shape has already.
    const socket = mouldedSocketFragment();
    expect(socket).toContain('* ribbed * mouldGroove + own + mouldLight');
    expect(1 - B.groove[2]).toBeGreaterThanOrEqual(0.4);
    const on = drawn(true);
    const groove = (on.socket.uniforms.uGroove!.value as THREE.Vector3).toArray();
    const collar = lookSettings.lights.micro.socket.collar;
    expect(collar).toBe(0.0026);
    expect(groove[0]).toBeCloseTo(collar, 9);
    expect(groove[1]).toBeCloseTo(collar + 0.001, 9);
    expect(groove[2]).toBe(0.55);
    on.dispose();
  });

  it('drawing three: the glass is seen through, most in its middle, and the filament covers what is behind it', () => {
    const B = lookSettings.lights.lampBody;
    // Bar (a): of what stands behind its middle the glass keeps well over a third.
    expect(1 - B.see[0]).toBeGreaterThanOrEqual(0.85);
    // The thick wall covers more than the middle, the edge line more than the wall, and none of them all.
    expect(B.see[1]).toBeGreaterThan(B.see[0]);
    expect(B.see[2]).toBeGreaterThan(B.see[1]);
    expect(B.see[2]).toBeLessThan(1);
    expect(B.see[3]).toBeGreaterThan(B.see[1]);
    expect(MICRO_LAMP_FRAGMENT).toContain('float cover = max(max(uSee.x, uSee.y * thick), max(uSee.z * line, uSee.w * max(legs, fold * burn)));');
    expect(MICRO_LAMP_FRAGMENT).toContain('cover = max(cover, burn * clamp(4.0 * white + 0.6 * glow, 0.0, 1.0));');
    // The glass's own light, lit and dark, is what it was, laid over what is behind: the cover is the fourth number.
    expect(MICRO_LAMP_FRAGMENT).toContain('gl_FragColor = vec4(dark * (1.0 - 0.7 * burn) + burning, clamp(cover, 0.0, 1.0));');
    const uniforms = microLampUniforms(setTexture([new THREE.Color('#ffffff')], 1));
    expect((uniforms.uSee!.value as THREE.Vector4).toArray()).toEqual([0.12, 0.45, 0.9, 0.7]);
  });

  it('drawing three: the glass is blended after the wire and before the glow, which keeps its place; no draw and no triangle more', () => {
    const off = drawn(false);
    const kept = { names: off.names, draws: off.draws, triangles: off.triangles, order: off.order };
    off.dispose();
    const on = drawn(true);
    expect([on.names, on.draws, on.triangles]).toEqual([kept.names, kept.draws, kept.triangles]);
    expect(on.lamp.transparent).toBe(true);
    expect(on.lamp.premultipliedAlpha).toBe(true);
    expect(on.lamp.blending).toBe(THREE.NormalBlending);
    // The glass still writes its depth: the glow behind it stays behind it, as it was.
    expect(on.lamp.depthWrite).toBe(true);
    expect(on.lamp.depthTest).toBe(true);
    // Its place: over the wire's 0, under the glow's when the glow is drawn last.
    expect(on.order[LAMP]).toBe(0.5);
    expect(on.order[LAMP]).toBeGreaterThan(0);
    expect(on.order[LAMP]).toBeLessThan(lookSettings.lights.glowLast.order);
    // Every other shape keeps the place it had.
    for (const name of on.names) if (name !== LAMP) expect(on.order[name], name).toBe(kept.order[name]);
    on.dispose();
  });

  it('drawing three: the lamps picked are put from the back to the front, and two at one depth keep their order', () => {
    // Five bulbs on the lens's own line, at 3, 1, 2, 1 and 4 metres before a lens that looks down -z from the origin.
    const places = new Float32Array(5 * 16);
    [3, 1, 2, 1, 4].forEach((depth, i) => {
      places[i * 16] = 1;
      places[i * 16 + 5] = 1;
      places[i * 16 + 10] = 1;
      places[i * 16 + 15] = 1;
      places[i * 16 + 14] = -depth;
    });
    const same = new THREE.Matrix4().elements;
    const picked = new Uint32Array([0, 1, 2, 3, 4]);
    const depths = new Float32Array(5);
    farthestFirst(picked, 5, places, same, same, depths);
    expect(Array.from(picked)).toEqual([4, 0, 2, 1, 3]);
    expect(Array.from(depths)).toEqual([4, 3, 2, 1, 1]);
    // Only the first n are touched, and the same lens gives the same order again.
    const some = new Uint32Array([0, 1, 2, 3, 4]);
    farthestFirst(some, 3, places, same, same, depths);
    expect(Array.from(some)).toEqual([0, 2, 1, 3, 4]);
    farthestFirst(picked, 5, places, same, same, depths);
    expect(Array.from(picked)).toEqual([4, 0, 2, 1, 3]);
    // The strand moved one metre nearer: the same order.
    const nearer = new THREE.Matrix4().makeTranslation(0, 0, 1).elements;
    farthestFirst(picked, 5, places, nearer, same, depths);
    expect(Array.from(picked)).toEqual([4, 0, 2, 1, 3]);
    expect(Array.from(depths, (d) => d + 0)).toEqual([3, 2, 1, 0, 0]);
  });
});
