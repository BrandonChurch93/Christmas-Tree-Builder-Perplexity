import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_TRIALS, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { PICK_PLACES, RING_AGAINST_GLSL, RING_GLSL, glassShare, pickBulbs, pickedVertex, ringAgainst, ringShare, unpickedVertex, writePick } from '../src/world/lights/pick';
import { poolOf } from '../src/world/lights/pool';
import { levelAsk } from '../src/scenes/levels';
import { BULB_FLOATS, windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

const SEED = config.seed;
const M = lookSettings.lights.micro;

afterEach(() => {
  setLook('fraser', false);
  setLook('lights', false);
  setLook('finebulb', false);
  setLook('glow', false);
});

/** A lens `metres` before a place, looking at it, with a picture `high` pixels high. */
function lensAt(place: THREE.Vector3, metres: number, fov: number, high = 1080): THREE.PerspectiveCamera {
  const lens = new THREE.PerspectiveCamera(fov, 16 / 9, 0.01, 50);
  const out = new THREE.Vector3(place.x, 0, place.z).normalize();
  lens.position.copy(place).addScaledVector(out, metres);
  lens.lookAt(place);
  lens.updateMatrixWorld(true);
  lens.updateProjectionMatrix();
  lens.userData.high = high;
  return lens;
}

/** Draws nothing: tells a mesh of the strand that a picture of this lens is about to be drawn, as the renderer does. */
function before(mesh: THREE.Object3D, lens: THREE.PerspectiveCamera): void {
  const renderer = { getRenderTarget: () => null, getDrawingBufferSize: (v: THREE.Vector2) => v.set((lens.userData.high * 16) / 9, lens.userData.high) };
  const m = mesh as THREE.Mesh;
  mesh.updateMatrixWorld(true);
  m.onBeforeRender(renderer as unknown as THREE.WebGLRenderer, new THREE.Scene(), lens, m.geometry, m.material as THREE.Material, null as unknown as THREE.Group);
}

function real(heightFt: number, amount: number) {
  setLook('fraser', true);
  setLook('lights', true);
  const tree = growTree('fraser', heightFt, SEED);
  const strand = windStrand(tree, amount, SEED);
  return { tree, strand };
}

describe('the fine bulb, picked by its share of the picture', () => {
  it('is a trial word that is off, and with it off the strand is what it was: three draws, no shape more, no word of the pick in a shader', () => {
    expect(LOOK_TRIALS).toContain('finebulb');
    expect(lookOn('finebulb')).toBe(false);
    const { tree, strand } = real(7.5, 400);
    const bulbs = buildBulbs(tree, strand, 'micro', []);
    expect(bulbs.draws).toBe(3);
    expect(bulbs.mesh.children.map((c) => c.name).filter((n) => n.endsWith('near'))).toEqual([]);
    expect(bulbs.mesh.children.length).toBe(2);
    bulbs.mesh.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial;
      expect(material.vertexShader).not.toContain('tPick');
      expect(material.uniforms.tPick).toBeUndefined();
    });
    bulbs.dispose();
  });

  it('reads the glass as the film builder measured it: 28 pixels of 1080 at 0.34 m in the nearest view of the page', () => {
    const lens = lensAt(new THREE.Vector3(0.5, 1, 0), 0.34, 34.5);
    const share = glassShare(0.34, lens.projectionMatrix.elements);
    expect(share).toBeCloseTo((M.glass.radius * 2) / (2 * 0.34 * Math.tan((34.5 * Math.PI) / 360)), 9);
    expect(Math.abs(share * 1080 - 28)).toBeLessThan(1);
    expect(glassShare(-1, lens.projectionMatrix.elements)).toBe(0);
  });

  it('adds a fine glass and a fine socket that draw no bulb until a lens is near, and then draw only the bulbs picked', () => {
    setLook('finebulb', true);
    const { tree, strand } = real(7.5, 400);
    const bulbs = buildBulbs(tree, strand, 'micro', []);
    expect(bulbs.draws).toBe(5);
    // The count told is still the strand as the whole tree draws it: what a picture draws is read from the renderer.
    expect(bulbs.triangles).toBeLessThan(15000);
    const mesh = bulbs.mesh as THREE.InstancedMesh;
    const glass = mesh.children.find((c) => c.name === 'bulbs near') as THREE.InstancedMesh;
    const sockets = mesh.children.find((c) => c.name === 'bulb sockets near') as THREE.InstancedMesh;
    expect(glass.count).toBe(0);
    expect(sockets.count).toBe(0);
    expect(glass.geometry.index!.count / 3).toBeGreaterThan(mesh.geometry.index!.count / 3);
    const o = 200 * BULB_FLOATS;
    const place = new THREE.Vector3(strand.bulbs[o]!, strand.bulbs[o + 1]!, strand.bulbs[o + 2]!);

    // The whole tree in the picture: no glass is a ninetieth of the height.
    before(mesh, lensAt(place, 4, 30));
    expect(glass.count).toBe(0);

    // A lens of the film, a third of a metre off: the bulb looked at is picked, and not the whole strand.
    const near = lensAt(place, 0.3, 19.2);
    before(mesh, near);
    const picked = glass.count;
    expect(picked).toBeGreaterThan(0);
    // The pick does not know what the boughs hide: every bulb in the picture down to the share is in it.
    expect(picked).toBeLessThan(strand.count / 4);
    expect(sockets.count).toBe(picked);
    const data = (mesh.material as THREE.ShaderMaterial).uniforms.tPick!.value.image.data as Float32Array;
    const row = PICK_PLACES * 4;
    expect(data[200 * row + 20]).toBe(1);
    let flags = 0;
    const numbers: number[] = [];
    for (let i = 0; i < strand.count; i += 1) flags += data[i * row + 20]!;
    for (let j = 0; j < picked; j += 1) numbers.push(data[j * row + 19]!);
    expect(flags).toBe(picked);
    expect(numbers).toContain(200);
    // A picked bulb's place in the picture is its own place in the strand.
    const j = numbers.indexOf(200);
    expect(data[j * row + 12]).toBeCloseTo(place.x, 6);
    expect(data[j * row + 13]).toBeCloseTo(place.y, 6);
    expect(data[j * row + 14]).toBeCloseTo(place.z, 6);

    // The same lens with a picture twice as high picks the same bulbs.
    const first = Array.from(data);
    before(sockets, lensAt(place, 0.3, 19.2, 2160));
    expect(glass.count).toBe(picked);
    expect(Array.from(data)).toEqual(first);

    // A bulb the strand does not show is not picked.
    bulbs.setShown(0, strand.bulbs[o + 3]!);
    before(mesh, near);
    expect(data[200 * row + 20]).toBe(0);
    // And back to the far lens: none.
    bulbs.setShown(0, 1);
    before(glass, lensAt(place, 4, 30));
    expect(glass.count).toBe(0);
    expect(data.some((v) => v !== 0)).toBe(false);
    bulbs.dispose();
  });

  it('picks by the share set, and leaves a bulb behind the lens or outside the picture', () => {
    const P = M.pick;
    const lens = new THREE.PerspectiveCamera(30, 16 / 9, 0.01, 50);
    lens.position.set(0, 0, 0);
    lens.lookAt(0, 0, -1);
    lens.updateMatrixWorld(true);
    lens.updateProjectionMatrix();
    const edge = (M.glass.radius * 2 * lens.projectionMatrix.elements[5]!) / (2 * P.share);
    const at = [
      [0, 0, -edge * 0.98], // just near enough
      [0, 0, -edge * 1.02], // just too far
      [0, 0, edge * 0.5], // behind the lens
      [edge * 0.9, 0, -edge * 0.5], // near enough, far out to the side
    ];
    const places = new Float32Array(at.length * 16);
    at.forEach((p, i) => new THREE.Matrix4().makeTranslation(p[0]!, p[1]!, p[2]!).toArray(places, i * 16));
    const into = new Uint32Array(at.length);
    const world = new THREE.Matrix4().elements;
    const n = pickBulbs(places, at.length, () => true, world, lens.matrixWorldInverse.elements, lens.projectionMatrix.elements, into);
    expect(Array.from(into.subarray(0, n))).toEqual([0]);
    expect(pickBulbs(places, at.length, (i) => i !== 0, world, lens.matrixWorldInverse.elements, lens.projectionMatrix.elements, into)).toBe(0);
    // A lens that is not a perspective lens picks none.
    const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 50);
    flat.updateMatrixWorld(true);
    expect(pickBulbs(places, at.length, () => true, world, flat.matrixWorldInverse.elements, flat.projectionMatrix.elements, into)).toBe(0);
    // The picture says whether it changed.
    const data = new Float32Array(PICK_PLACES * at.length * 4);
    const scratch = new Float32Array(data.length);
    into[0] = 0;
    expect(writePick(data, into, 1, at.length, places, null, scratch)).toBe(true);
    expect(writePick(data, into, 1, at.length, places, null, scratch)).toBe(false);
    expect(writePick(data, into, 0, at.length, places, null, scratch)).toBe(true);
  });

  it('turns a shader of the strand into its two picking forms and refuses one it does not know', () => {
    const source = 'attribute vec3 a;\nvoid main() {\n  vec4 p = instanceMatrix * vec4(a, 1.0);\n  float n = float(gl_InstanceID);\n  vec3 c = instanceColor;\n  gl_Position = p;\n}';
    const fine = pickedVertex(source);
    expect(fine).toContain('pickPlace * vec4(a, 1.0)');
    expect(fine).toContain('float(pickBulb)');
    expect(fine).toContain('vec3 c = pickTint.rgb');
    expect(fine).not.toContain('instanceMatrix');
    const coarse = unpickedVertex(source);
    expect(coarse).toContain('instanceMatrix * vec4(a, 1.0)');
    expect(coarse.trimEnd().endsWith('gl_Position = vec4(2.0, 2.0, 2.0, 1.0);\n}')).toBe(true);
    expect(() => pickedVertex('void f() {}')).toThrow();
    expect(() => unpickedVertex('void f() {}')).toThrow();
  });

  it("brings the light of a fine socket's top in by the glass's share of the picture: nothing where the bulb is picked, whole at a set share over it", () => {
    const P = M.pick;
    expect(ringShare(P.share)).toBe(0);
    expect(ringShare(P.share * 0.5)).toBe(0);
    expect(ringShare(P.share * (1 + (P.ringWhole - 1) / 2))).toBeCloseTo(0.5, 9);
    expect(ringShare(P.share * P.ringWhole)).toBe(1);
    expect(ringShare(1)).toBe(1);
    // Whole where the glass is 20 pixels wide in a picture 1080 high, and the same in one 2160 high: the share
    // of a glass does not know the picture's height.
    expect(P.share * P.ringWhole * 1080).toBeGreaterThan(19.5);
    expect(P.share * P.ringWhole * 1080).toBeLessThan(20.5);
    const lens = lensAt(new THREE.Vector3(0.5, 1, 0), 0.5, 30);
    const tall = lensAt(new THREE.Vector3(0.5, 1, 0), 0.5, 30, 2160);
    expect(ringShare(glassShare(0.5, tall.projectionMatrix.elements))).toBe(ringShare(glassShare(0.5, lens.projectionMatrix.elements)));
    // The top's whole strength under the word is no more than the one the fine shapes were first given.
    expect(P.ringTop).toBeLessThanOrEqual(M.rim.top);
    expect(P.ringTop).toBeGreaterThan(0);
  });

  it('tells the sockets of the rule only with the word on: off, a socket is drawn by the words and the numbers it had', () => {
    const { tree, strand } = real(7.5, 400);
    const sockets = (bulbs: ReturnType<typeof buildBulbs>): THREE.ShaderMaterial[] =>
      bulbs.mesh.children.filter((c) => c.name.startsWith('bulb sockets')).map((c) => (c as THREE.Mesh).material as THREE.ShaderMaterial);
    for (const fine of [false, true]) {
      const off = buildBulbs(tree, strand, 'micro', [], { fine });
      for (const m of sockets(off)) {
        expect(m.defines ?? {}).not.toHaveProperty('RING_SHARE');
        expect(m.uniforms.uRing).toBeUndefined();
        expect(m.uniforms.uRingNear).toBeUndefined();
        expect((m.uniforms.uRim!.value as THREE.Vector3).x).toBe(M.rim.top);
      }
      expect(sockets(off).length).toBe(1);
      off.dispose();
    }
    setLook('finebulb', true);
    for (const fine of [false, true]) {
      const on = buildBulbs(tree, strand, 'micro', [], { fine });
      // The shapes for the whole tree and the fine shapes of the bulbs picked; with every bulb fine, the one socket.
      expect(sockets(on).length).toBe(fine ? 1 : 2);
      for (const m of sockets(on)) {
        expect(m.defines).toHaveProperty('RING_SHARE');
        expect(m.vertexShader).toContain(RING_GLSL);
        expect(m.fragmentShader).toContain('top *= vRing;');
        const ring = m.uniforms.uRing!.value as THREE.Vector3;
        expect(ring.x).toBe(M.pick.share);
        expect(ring.y).toBeCloseTo(M.pick.share * M.pick.ringWhole, 12);
        expect(ring.z).toBe(M.glass.radius * 2);
        expect((m.uniforms.uRim!.value as THREE.Vector3).x).toBe(M.pick.ringTop);
        expect((m.uniforms.uRim!.value as THREE.Vector3).y).toBe(M.rim.through);
        // The ring's own rule (decision (131)): the glass's half width and the reach of its light on the top.
        expect((m.uniforms.uRingNear!.value as THREE.Vector2).toArray()).toEqual([M.glass.radius, M.pick.ringReach]);
        expect(m.fragmentShader).toContain(RING_AGAINST_GLSL);
      }
      on.dispose();
    }
  });

  it("draws the ring in the socket's own green, lit only where the glass stands against it", () => {
    const P = M.pick;
    const G = M.glass;
    const S = M.socket;
    // The flat top runs from the glass's wall to the collar's edge (socketGeometry): the light is whole at the wall,
    // half way out at half the reach, and nothing from the reach on, so the outer part of the top is the husk's green.
    const inner = G.radius * 1.02;
    const outer = S.radius * 0.93;
    expect(ringAgainst(G.radius)).toBe(1);
    expect(ringAgainst(0)).toBe(1);
    expect(ringAgainst(G.radius + P.ringReach / 2)).toBeCloseTo(0.5, 9);
    expect(ringAgainst(G.radius + P.ringReach)).toBe(0);
    expect(ringAgainst(outer)).toBe(0);
    expect(ringAgainst(inner)).toBeGreaterThan(0.95);
    // The reach is under two thirds of the top's width: a part of the ring stays unlit.
    expect(P.ringReach).toBeGreaterThan(0);
    expect(P.ringReach).toBeLessThan((outer - inner) * 0.67);
    for (let r = G.radius; r < outer; r += 0.0001) expect(ringAgainst(r + 0.0001)).toBeLessThanOrEqual(ringAgainst(r));
    // The shader does the same sum, and the ring's light is the green times the bulb's brightness: no word of the
    // bulb's colour stands in the ring's term, so a warm bulb does not turn the ring yellow.
    expect(RING_AGAINST_GLSL).toContain('1.0 - smoothstep(0.0, uRingNear.y, length(vOwn.xz) - uRingNear.x)');
    const { tree, strand } = real(7.5, 400);
    setLook('finebulb', true);
    const on = buildBulbs(tree, strand, 'micro', [], { fine: true });
    const socket = (on.mesh.children.find((c) => c.name.startsWith('bulb sockets')) as THREE.Mesh).material as THREE.ShaderMaterial;
    expect(socket.fragmentShader).toContain('uColour * (dot(vBulb, vec3(0.2126, 0.7152, 0.0722)) * top * max(0.0, vUp) * against * under)');
    // The husk under the rim keeps its own share in the bulb's colour, as with the word off.
    expect(socket.fragmentShader).toContain('(uColour + uSheen) * vBulb * (uRim.y * under)');
    on.dispose();
    // With the word off the shader has the top and the husk in one sum, as it had.
    setLook('finebulb', false);
    const off = buildBulbs(tree, strand, 'micro', [], { fine: true });
    const plain = (off.mesh.children.find((c) => c.name.startsWith('bulb sockets')) as THREE.Mesh).material as THREE.ShaderMaterial;
    expect(plain.defines ?? {}).not.toHaveProperty('RING_SHARE');
    expect(plain.fragmentShader).toContain('float rim = (top * max(0.0, vUp) + uRim.y) * under;');
    off.dispose();
  });

  it('picks no bulb at the low level, and picks at the medium level as at the high', () => {
    setLook('finebulb', true);
    const { tree, strand } = real(7.5, 400);
    const bulbs = buildBulbs(tree, strand, 'micro', []);
    const mesh = bulbs.mesh as THREE.InstancedMesh;
    const glass = mesh.children.find((c) => c.name === 'bulbs near') as THREE.InstancedMesh;
    const sockets = mesh.children.find((c) => c.name === 'bulb sockets near') as THREE.InstancedMesh;
    const o = 200 * BULB_FLOATS;
    const near = lensAt(new THREE.Vector3(strand.bulbs[o]!, strand.bulbs[o + 1]!, strand.bulbs[o + 2]!), 0.3, 19.2);
    const pool = poolOf(tree);
    const picked: Record<string, number> = {};
    for (const level of ['high', 'medium', 'low', 'high'] as const) {
      pool.setDetail(levelAsk(config.levels as never, level).detail);
      before(mesh, near);
      expect(sockets.count).toBe(glass.count);
      picked[level] = glass.count;
    }
    expect(picked.high).toBeGreaterThan(0);
    expect(picked.medium).toBe(picked.high);
    expect(picked.low).toBe(0);
    const data = (mesh.material as THREE.ShaderMaterial).uniforms.tPick!.value.image.data as Float32Array;
    pool.setDetail(levelAsk(config.levels as never, 'low').detail);
    before(mesh, near);
    // No bulb is hidden from the shapes for the whole tree either.
    expect(data.some((v) => v !== 0)).toBe(false);
    pool.setDetail(1);
    bulbs.dispose();
  });
  it("draws the fine glass by the far glass's own rule where the word glow is on with it: one swell in both, so a picked bulb does not jump", () => {
    setLook('finebulb', true);
    setLook('glow', true);
    const { tree, strand } = real(7.5, 400);
    const bulbs = buildBulbs(tree, strand, 'micro', []);
    const mesh = bulbs.mesh as THREE.InstancedMesh;
    const far = mesh.material as THREE.ShaderMaterial;
    const near = (mesh.children.find((c) => c.name === 'bulbs near') as THREE.InstancedMesh).material as THREE.ShaderMaterial;
    for (const m of [far, near]) {
      expect(m.vertexShader).toContain('uSwell');
      expect(m.vertexShader).toContain('tPick');
    }
    expect(near.uniforms).toBe(far.uniforms);
    expect(far.uniforms.uSwell!.value.x).toBe(lookSettings.lights.glowTrial.swell);
    bulbs.dispose();
    // With glow off and the pick on, neither has a word of the swell.
    setLook('glow', false);
    const plain = buildBulbs(tree, strand, 'micro', []);
    plain.mesh.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial;
      expect(m.vertexShader).not.toContain('uSwell');
    });
    plain.dispose();
  });
});
