// The real glass balls and the strand's pool (row 95): cap, loop and hook read the look unit's pool of bulbs by its
// own names, on every ball but the one with its own picture, so that a bulb reaches a ball from one place only.
// No picture is drawn here: a renderer that only writes down what it is handed stands in for the graphics card.
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { BULB_POOL_GLSL, emptyPool, type TreePool } from '../src/world/lights/pool';
import { ballFragment, buildRealBalls, type PlacedBall } from '../src/world/ornaments/balls';
import { ornamentSettings, setBallGleamLook } from '../src/world/ornaments/ornamentSettings';
import { boxSpace } from '../src/world/ornaments/roomSpace';

// The balls' gleam (decision (367), point 4) has its own word and its own file, tests/world-ball-gleam.test.ts: with
// it on the glass's crown reads the pool's far light as well. This file holds the drawing with that word off.
beforeAll(() => setBallGleamLook(false));
afterAll(() => setBallGleamLook(null));

type Drawn = { batch: string; own: number; material: THREE.ShaderMaterial };

/** A renderer that draws nothing and writes down every batch it is handed. */
function renderer() {
  const drawn: Drawn[] = [];
  let target: unknown = null;
  const r = {
    info: { render: { calls: 0, triangles: 0 } },
    coordinateSystem: THREE.WebGLCoordinateSystem,
    getRenderTarget: () => target,
    setRenderTarget: (t: unknown) => { target = t; },
    getActiveCubeFace: () => 0,
    getActiveMipmapLevel: () => 0,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(960, 540),
    render: () => {},
    renderBufferDirect: (_camera: THREE.Camera, _scene: unknown, _geometry: unknown, material: THREE.ShaderMaterial, mesh: THREE.Mesh) => {
      drawn.push({ batch: mesh.name, own: material.uniforms.uOwn!.value as number, material });
    },
  };
  return { r: r as unknown as THREE.WebGLRenderer, drawn };
}

const ball = (x: number, radius: number, seed: number): PlacedBall => ({
  centre: [x, 1, 0], radius, capRadius: 0.011, plainCap: false, colour: [0.6, 0.4, 0.1], stem: null, seed,
});

/** Three balls in a plain box with the lens of a frame before them: the middle one wide enough for a picture of its own. */
function stage(pool?: TreePool) {
  const real = buildRealBalls([ball(-0.2, 0.025, 1), ball(0, 0.045, 2), ball(0.2, 0.0335, 3)], { crown: null, pictureAt: [0, 1, 0], space: boxSpace('test', [-3, 0, -3], [3, 3, 3]), pool });
  const scene = new THREE.Scene();
  scene.add(real.group);
  scene.updateMatrixWorld(true);
  const own = new THREE.PerspectiveCamera(30, 16 / 9, 0.01, 30);
  own.position.set(0, 1, 0.5);
  own.lookAt(0, 1, 0);
  own.updateMatrixWorld(true);
  const mirror = new THREE.PerspectiveCamera(30, 16 / 9, 0.01, 30);
  mirror.position.set(0.4, -1, 6);
  mirror.lookAt(0, 1, 0);
  mirror.updateMatrixWorld(true);
  mirror.userData.floorMirror = true;
  const drawer = real.group.children[0] as THREE.Mesh;
  const draw = (r: THREE.WebGLRenderer, camera: THREE.Camera): void => drawer.onBeforeRender(r, scene, camera, drawer.geometry, drawer.material as THREE.Material, null as never);
  real.setWhole(true);
  real.setTime(2);
  return { real, own, mirror, draw };
}

/** A pool with five bulbs in it, beside the left ball's cap. */
function filled(): TreePool {
  const pool = emptyPool();
  const bulbs = new Float32Array(5 * 4);
  for (let i = 0; i < 5; i += 1) bulbs.set([-0.2 + 0.02 * i, 1.05, 0.02, i / 5], i * 4);
  pool.add({ strand: { bulbs, count: 5 }, floats: 4, colours: () => null, range: () => [0, 1] });
  return pool;
}

describe('the real glass balls and the strand\'s pool', () => {
  it('reads the pool in the drawing of cap and wire only; on the ball with its own picture the matte crown alone takes a share', () => {
    const text = ballFragment();
    // The look unit's piece stands in the drawing once, whole, as its file hands it out.
    expect(text.split(BULB_POOL_GLSL).length).toBe(2);
    const rest = text.replace(BULB_POOL_GLSL, '');
    // One reading of the near bulbs and one of the far light, both after the glass's own branch has ended.
    const metal = rest.indexOf('The pressed brass sheet');
    expect(metal).toBeGreaterThan(0);
    expect(rest.split('bulbsAt(').length).toBe(2);
    expect(rest.split('bulbFarAt(').length).toBe(2);
    expect(rest.split('bulbGlowAt(').length).toBe(1);
    expect(rest.indexOf('bulbsAt(')).toBeGreaterThan(metal);
    expect(rest.indexOf('bulbFarAt(')).toBeGreaterThan(metal);
    // Both stand behind the word that says this batch has no picture of its own. One thing passes it since the
    // lead's order of 2:14 PM MT, Dec 13 (the cap's matte finish): the crown's sheet of a ball with its own
    // picture, by the settings' own share; the wire, the hook and the plain cup of such a ball read none.
    expect(rest).toContain('float pooled = uOwn < 0.5 ? 1.0 : (sheet && !cup ? uMatte.z : 0.0);');
    expect(rest).toContain('col += lit * metal * keeps * pooled;');
    const gate = rest.indexOf('if (pooled > 0.0) {', metal);
    expect(gate).toBeGreaterThan(metal);
    expect(rest.indexOf('bulbFarAt(')).toBeGreaterThan(gate);
    expect(rest.indexOf('bulbsAt(')).toBeGreaterThan(gate);
    // And the mirrored points of the glass stay out of the ball with its own picture, as before.
    expect(rest).toContain('if (uLights.x < 0.5 || uOwn > 0.5) return vec3(0.0);');
  });

  it('tells the scene the length of each face of a picture, so that a wall its lens took out stands in the picture', () => {
    // The black face at hang 345 (Dec 13): a wall opened for the lens was out of the ball's picture too, and a mirror
    // ball turned to it showed the ground colour. The scene puts the wall back for the length of each face.
    const { real, own, draw } = stage();
    const { r } = renderer();
    const told: boolean[] = [];
    let whole = false;
    const during: boolean[] = [];
    (r as unknown as { render: () => void }).render = () => { during.push(whole); };
    real.setPictureRoom((taking) => {
      told.push(taking);
      whole = taking;
    });
    draw(r, own);
    // A frame drawn whole takes the shared picture and the widest ball's own: twelve faces, each told on and off.
    expect(real.stats.frame.faces).toBe(12);
    // Every face is drawn inside its word; the one draw outside is the first frame's warming of the programs.
    expect(during.filter((on) => on).length).toBe(12);
    expect(during.filter((on) => !on).length).toBe(1);
    expect(told).toEqual(Array.from({ length: 24 }, (_, i) => i % 2 === 0));
    expect(whole).toBe(false);
    // Told nothing once the word is taken back.
    real.setPictureRoom(null);
    real.setTime(3);
    draw(r, own);
    expect(told.length).toBe(24);
    expect(during.filter((on) => on).length).toBe(12);
    expect(during.length).toBe(25);
    real.dispose();
  });

  it('hands every batch the pool\'s own uniforms, so they follow the strand, and the shares of the settings', () => {
    const pool = filled();
    const { real, own, draw } = stage(pool);
    const { r, drawn } = renderer();
    draw(r, own);
    expect(drawn.length).toBeGreaterThan(0);
    for (const d of drawn) {
      for (const [name, uniform] of Object.entries(pool.uniforms)) expect(d.material.uniforms[name], `${d.batch}: ${name}`).toBe(uniform);
      const metal = d.material.uniforms.uPoolMetal!.value as THREE.Vector3;
      expect([metal.x, metal.y, metal.z]).toEqual([ornamentSettings.pool.sheet, ornamentSettings.pool.wire, ornamentSettings.pool.far]);
    }
    // The middle ball has its own picture: its batches say so and the others do not, which is what the drawing asks.
    expect(real.stats.own).toBe(1);
    expect(drawn.some((d) => d.own === 1)).toBe(true);
    expect(drawn.some((d) => d.own === 0)).toBe(true);
    for (const d of drawn) expect(d.batch.includes('own'), d.batch).toBe(d.own === 1);
    real.dispose();
    // The pool was handed in: it is the tree's and is not let go with the balls.
    expect(pool.bulbs).toBe(5);
  });

  it('brings the pool up to the frame once at each draw of the frame\'s own camera, and tells what it holds', () => {
    const pool = filled();
    let synced = 0;
    const sync = pool.sync.bind(pool);
    pool.sync = () => { synced += 1; sync(); };
    const { real, own, mirror, draw } = stage(pool);
    const { r } = renderer();
    expect(real.stats.pool).toEqual([0, 0]);
    draw(r, own);
    expect(synced).toBe(1);
    expect(real.stats.pool).toEqual([5, pool.reads]);
    // The floor's second draw is handed the balls as they were left: nothing is brought up again.
    draw(r, mirror);
    expect(synced).toBe(1);
    real.setTime(2 + 1 / 30);
    draw(r, own);
    expect(synced).toBe(2);
  });

  it('with no pool handed in reads one with no bulb in it', () => {
    const { real, own, draw } = stage();
    const { r, drawn } = renderer();
    draw(r, own);
    expect(real.stats.pool[0]).toBe(0);
    for (const d of drawn) expect(d.material.uniforms.tBulbCells).toBeDefined();
    expect(() => real.dispose()).not.toThrow();
  });
});
