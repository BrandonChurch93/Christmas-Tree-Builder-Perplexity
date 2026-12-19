// The balls' picture of the room at the low level (Decision (252) point 4 a): the live app takes the shared
// picture once, at the build and anew when the scene says the room has changed (the room, the lamps or a switch),
// at the smaller width; a steady frame takes no face. A film frame and a still keep six faces a frame at the
// settings' own width, and the other levels keep their clock. No picture is drawn here: a renderer that only
// writes down what it is asked stands in for the graphics card.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { sampleShare } from '../src/core/samplePattern';
import { buildRealBalls, disposePictures, sharedFacesFor, type PlacedBall } from '../src/world/ornaments/balls';
import { ornamentSettings } from '../src/world/ornaments/ornamentSettings';
import { boxSpace } from '../src/world/ornaments/roomSpace';

type Call = { what: string; width?: number; lods?: number };

/** A renderer that draws nothing and writes down every face it is asked to take (with its width) and every batch it is handed (with the halvings it reads). */
function renderer() {
  const calls: Call[] = [];
  let target: unknown = null;
  const r = {
    info: { render: { calls: 0, triangles: 0 } },
    coordinateSystem: THREE.WebGLCoordinateSystem,
    getRenderTarget: () => target,
    setRenderTarget: (t: unknown) => { target = t; },
    getActiveCubeFace: () => 0,
    getActiveMipmapLevel: () => 0,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(960, 540),
    // A face of a picture is drawn into a cube; the one draw that warms the programs after a build is not one.
    render: () => {
      const cube = target as THREE.WebGLCubeRenderTarget | null;
      if (cube?.isWebGLCubeRenderTarget) calls.push({ what: 'face', width: cube.width });
    },
    renderBufferDirect: (_camera: THREE.Camera, _scene: unknown, _geometry: unknown, material: THREE.ShaderMaterial) => {
      calls.push({ what: 'batch', lods: material.uniforms.uLods!.value as number });
    },
  };
  return { r: r as unknown as THREE.WebGLRenderer, calls };
}

const ball = (x: number, y: number, radius: number, seed: number): PlacedBall => ({
  centre: [x, y, 0], radius, capRadius: 0.011, plainCap: false, colour: [0.6, 0.4, 0.1], stem: null, seed,
});

/** Three balls in a plain box, in a scene, with a lens before them: the middle one wide enough for a picture of its own. */
function stage() {
  const real = buildRealBalls([ball(-0.2, 1, 0.025, 1), ball(0, 1, 0.045, 2), ball(0.2, 1, 0.0335, 3)], { crown: null, pictureAt: [0, 1, 0], space: boxSpace('test', [-3, 0, -3], [3, 3, 3]) });
  const scene = new THREE.Scene();
  scene.add(real.group);
  scene.updateMatrixWorld(true);
  const lens = new THREE.PerspectiveCamera(30, 16 / 9, 0.01, 30);
  lens.position.set(0, 1, 0.5);
  lens.lookAt(0, 1, 0);
  lens.updateMatrixWorld(true);
  lens.userData.frameOwn = true;
  const drawer = real.group.children[0] as THREE.Mesh;
  let frames = 0;
  /** One frame of the live app, a sixtieth of a second after the last: how many faces it took. */
  const frame = (r: THREE.WebGLRenderer): number => {
    real.setTime(frames / 60);
    frames += 1;
    drawer.onBeforeRender(r, scene, lens, drawer.geometry, drawer.material as THREE.Material, null as never);
    return real.stats.frame.faces;
  };
  /** The faces each of the next frames took, as one word: '111111000' is six frames of a face each and three of none. */
  const run = (r: THREE.WebGLRenderer, n: number): string => Array.from({ length: n }, () => frame(r)).join('');
  return { real, frame, run };
}

const P = ornamentSettings.picture;
const halvings = (size: number): number => Math.log2(size);

describe('the balls\' picture of the room at the low level', () => {
  afterEach(() => {
    sampleShare.value = 0;
    disposePictures();
  });

  it('names the low level and a width of 128 pixels in the settings, and keeps the film\'s and the still\'s width at every level', () => {
    expect(P.onceAt).toEqual(['low']);
    expect([P.size, P.lowSize]).toEqual([256, 128]);
    expect(['high', 'medium', 'low'].map((q) => sharedFacesFor(false, q))).toEqual([256, 256, 128]);
    expect(['high', 'medium', 'low'].map((q) => sharedFacesFor(true, q))).toEqual([256, 256, 256]);
  });

  it('names high and medium, and not low, as the levels at which the live app takes a ball\'s own picture', () => {
    // Why this is held (row 176): if Low ever takes a ball's own picture, the look builder's condition for the fir at Low is needed in that picture too.
    expect(P.ownAt).toEqual(['high', 'medium']);
  });

  it('takes the picture once at the build, a face a frame at 128 pixels, and no face in a steady frame after', () => {
    const { real, run } = stage();
    const { r, calls } = renderer();
    real.setQuality('low');
    real.setWhole(false);
    // Six frames of one face each; then two seconds of steady frames, eight times the other levels' clock: none.
    expect(run(r, 6)).toBe('111111');
    expect(real.stats.drawn).toBe(true);
    expect(run(r, 120)).toBe('0'.repeat(120));
    expect(real.stats.taken).toEqual([1, 0]);
    // Every face was taken 128 pixels wide, and the balls read the picture by that width's halvings.
    const faces = calls.filter((c) => c.what === 'face');
    expect(faces.length).toBe(6);
    expect(faces.every((c) => c.width === 128)).toBe(true);
    expect(real.stats.sharedFaces).toBe(128);
    const batches = calls.filter((c) => c.what === 'batch');
    expect(batches.length).toBeGreaterThan(0);
    expect(batches.every((c) => c.lods === halvings(128))).toBe(true);
    real.dispose();
  });

  it('takes it anew when the scene says the room has changed, and once more when the word comes while it is being taken', () => {
    const { real, run } = stage();
    const { r } = renderer();
    real.setQuality('low');
    real.setWhole(false);
    expect(run(r, 30)).toBe('111111' + '0'.repeat(24));
    // The scene's word for a change of the lamps or of a switch.
    real.stale();
    expect(run(r, 30)).toBe('111111' + '0'.repeat(24));
    expect(real.stats.taken).toEqual([2, 0]);
    // Another room.
    real.setSpace(boxSpace('other', [-2, 0, -2], [2, 3, 2]));
    expect(run(r, 30)).toBe('111111' + '0'.repeat(24));
    expect(real.stats.taken).toEqual([3, 0]);
    // The same room told again is no change.
    real.setSpace(boxSpace('other', [-2, 0, -2], [2, 3, 2]));
    expect(run(r, 12)).toBe('0'.repeat(12));
    // A word in the third frame of a take: that take is ended, and the picture is taken once more after it.
    real.stale();
    expect(run(r, 3)).toBe('111');
    real.stale();
    expect(run(r, 30)).toBe('111' + '111111' + '0'.repeat(21));
    expect(real.stats.taken).toEqual([5, 0]);
    real.dispose();
  });

  it('takes it anew at each build of the balls, the picture of the last build read meanwhile', () => {
    const first = stage();
    const { r } = renderer();
    first.real.setQuality('low');
    first.real.setWhole(false);
    expect(first.run(r, 20)).toBe('111111' + '0'.repeat(14));
    first.real.dispose();
    const next = stage();
    next.real.setQuality('low');
    next.real.setWhole(false);
    // The kept picture is whole: the new balls are drawn from their first frame, and take their own behind it.
    expect(next.frame(r)).toBe(1);
    expect(next.real.stats.drawn).toBe(true);
    expect(next.run(r, 25)).toBe('11111' + '0'.repeat(20));
    expect(next.real.stats.taken).toEqual([1, 0]);
    next.real.dispose();
  });

  it('keeps the clock at the other levels: a picture every quarter of a second, 256 pixels wide', () => {
    for (const quality of ['high', 'medium']) {
      disposePictures();
      const { real, frame } = stage();
      const { r, calls } = renderer();
      real.setQuality(quality);
      real.setWhole(false);
      let faces = 0;
      for (let f = 0; f < 120; f += 1) faces += frame(r);
      // Two seconds: the shared picture and the widest ball's own, each well more than once.
      expect(real.stats.taken[0], quality).toBeGreaterThanOrEqual(4);
      expect(real.stats.taken[1], quality).toBeGreaterThanOrEqual(4);
      expect(faces, quality).toBeGreaterThanOrEqual(48);
      expect(real.stats.sharedFaces, quality).toBe(256);
      expect(new Set(calls.filter((c) => c.what === 'face').map((c) => c.width)), quality).toEqual(new Set([256, 512]));
      real.dispose();
    }
  });

  it('gives a film frame and a still their six faces a frame at 256 pixels, at the low level too, and goes back to the one picture after', () => {
    const { real, frame, run } = stage();
    const { r, calls } = renderer();
    real.setQuality('low');
    real.setWhole(false);
    expect(run(r, 12)).toBe('111111000000');
    // A still: whole, six faces of the shared picture and six of the widest ball's own, in every frame.
    real.setWhole(true);
    calls.length = 0;
    expect([frame(r), frame(r), frame(r)]).toEqual([12, 12, 12]);
    const still = [...Array<number>(6).fill(256), ...Array<number>(6).fill(512)];
    expect(calls.filter((c) => c.what === 'face').map((c) => c.width)).toEqual([...still, ...still, ...still]);
    expect(real.stats.sharedFaces).toBe(256);
    expect(calls.filter((c) => c.what === 'batch').every((c) => c.lods === halvings(256) || c.lods === halvings(512))).toBe(true);
    // Back in the live app: the picture is taken anew at 128 pixels, the still's read at its own width meanwhile.
    real.setWhole(false);
    calls.length = 0;
    expect(frame(r)).toBe(1);
    expect(real.stats.sharedFaces).toBe(256);
    expect(run(r, 17)).toBe('11111' + '0'.repeat(12));
    expect(real.stats.sharedFaces).toBe(128);
    expect(calls.filter((c) => c.what === 'face').every((c) => c.width === 128)).toBe(true);
    real.dispose();
  });

  it('takes the picture anew at the other width when the level changes, with no frame in which the balls are not drawn', () => {
    const { real, frame, run } = stage();
    const { r } = renderer();
    real.setQuality('medium');
    real.setWhole(false);
    run(r, 12);
    expect(real.stats.sharedFaces).toBe(256);
    real.setQuality('low');
    const widths: number[] = [];
    for (let f = 0; f < 12; f += 1) {
      frame(r);
      expect(real.stats.drawn, `frame ${f}`).toBe(true);
      widths.push(real.stats.sharedFaces);
    }
    // A take that was under way at the old width is dropped; six frames later the smaller picture is read.
    expect(widths.slice(0, 5)).toEqual([256, 256, 256, 256, 256]);
    expect(widths.slice(6)).toEqual([128, 128, 128, 128, 128, 128]);
    expect(run(r, 60)).toBe('0'.repeat(60));
    real.dispose();
  });
});
