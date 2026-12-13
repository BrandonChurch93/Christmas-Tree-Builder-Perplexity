// The real glass balls before the floor's second camera (row 96, part b): a camera that carries the mark
// `floorMirror` is handed the balls as the frame's own draw left them. No picture is drawn here: a renderer that
// only writes down what it is asked stands in for the graphics card.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { sampleShare } from '../src/core/samplePattern';
import { buildRealBalls, disposePictures, type PlacedBall } from '../src/world/ornaments/balls';
import { boxSpace } from '../src/world/ornaments/roomSpace';

type Call = { what: string; camera?: THREE.Camera; batch?: string; count?: number; list?: number; room?: unknown };

/** A renderer that draws nothing and writes down every picture it is asked to take and every batch it is handed. */
function renderer() {
  const calls: Call[] = [];
  let target: unknown = null;
  const r = {
    info: { render: { calls: 0, triangles: 0 } },
    coordinateSystem: THREE.WebGLCoordinateSystem,
    getRenderTarget: () => target,
    setRenderTarget: (t: unknown) => { target = t; calls.push({ what: 'target' }); },
    getActiveCubeFace: () => 0,
    getActiveMipmapLevel: () => 0,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(960, 540),
    render: (_scene: THREE.Scene, camera: THREE.Camera) => { calls.push({ what: 'render', camera }); },
    renderBufferDirect: (camera: THREE.Camera, _scene: unknown, geometry: THREE.InstancedBufferGeometry, material: THREE.ShaderMaterial, mesh: THREE.Mesh) => {
      const list = material.uniforms.tList!.value as THREE.DataTexture;
      calls.push({ what: 'batch', camera, batch: mesh.name, count: geometry.instanceCount, list: list.version, room: material.uniforms.tRoom!.value });
    },
  };
  return { r: r as unknown as THREE.WebGLRenderer, calls };
}

const ball = (x: number, y: number, radius: number, seed: number): PlacedBall => ({
  centre: [x, y, 0], radius, capRadius: 0.011, plainCap: false, colour: [0.6, 0.4, 0.1], stem: null, seed,
});

/** Three balls in a plain box, in a scene, with the lens of a frame before them: the middle one wide enough for a picture of its own. */
function stage() {
  const real = buildRealBalls([ball(-0.2, 1, 0.025, 1), ball(0, 1, 0.045, 2), ball(0.2, 1, 0.0335, 3)], { crown: null, pictureAt: [0, 1, 0], space: boxSpace('test', [-3, 0, -3], [3, 3, 3]) });
  const scene = new THREE.Scene();
  scene.add(real.group);
  scene.updateMatrixWorld(true);
  const own = new THREE.PerspectiveCamera(30, 16 / 9, 0.01, 30);
  own.position.set(0, 1, 0.5);
  own.lookAt(0, 1, 0);
  own.updateMatrixWorld(true);
  own.userData.frameOwn = true;
  // The floor's camera: the frame's own, turned over in the floor, far enough that every level would be another.
  const mirror = new THREE.PerspectiveCamera(30, 16 / 9, 0.01, 30);
  mirror.position.set(0.4, -1, 6);
  mirror.lookAt(0, 1, 0);
  mirror.updateMatrixWorld(true);
  mirror.userData.floorMirror = true;
  const drawer = real.group.children[0] as THREE.Mesh;
  const draw = (r: THREE.WebGLRenderer, camera: THREE.Camera): void => drawer.onBeforeRender(r, scene, camera, drawer.geometry, drawer.material as THREE.Material, null as never);
  return { real, own, mirror, draw };
}

/** What the frame's own draw of one sample did: every call, with the cameras left out, and the numbers the tool reads. */
const told = (calls: readonly Call[], stats: unknown): string => JSON.stringify({ calls: calls.map((c) => ({ ...c, camera: undefined, room: undefined })), stats });

describe('the real glass balls before the floor\'s second camera', () => {
  afterEach(() => { sampleShare.value = 0; });

  it('draws what the frame\'s own draw left in hand: no picture taken, no level picked, nothing written', () => {
    const { real, own, mirror, draw } = stage();
    const { r, calls } = renderer();
    real.setWhole(true);
    sampleShare.value = 0;
    real.setTime(2);
    draw(r, own);
    // The frame's own draw: both pictures whole, six faces each, and the middle ball reads its own.
    expect(calls.filter((c) => c.what === 'render').length).toBe(1 + 12);
    expect(real.stats.taken).toEqual([1, 1]);
    expect(real.stats.own).toBe(1);
    expect(real.stats.levels).toEqual([1, 2, 0]);
    const drawn = calls.filter((c) => c.what === 'batch');
    expect(drawn.length).toBe(real.stats.draws);
    expect(drawn.length).toBeGreaterThan(0);
    for (const c of drawn) expect(c.camera).toBe(own);

    // The floor's camera, from where every level would be another and a ball's own picture would not be due.
    const before = JSON.stringify(real.stats);
    const at = calls.length;
    draw(r, mirror);
    const again = calls.slice(at);
    // No picture: nothing but the batches is asked of the renderer, no target is set.
    expect(again.every((c) => c.what === 'batch')).toBe(true);
    // The same batches in the same order, each with the count, the list and the picture the own draw gave it.
    expect(again.map((c) => ({ ...c, camera: undefined }))).toEqual(drawn.map((c) => ({ ...c, camera: undefined })));
    for (const c of again) expect(c.camera).toBe(mirror);
    // And no number the frame's own draw or the tool reads has moved.
    expect(JSON.stringify(real.stats)).toBe(before);
  });

  it('leaves the frame\'s next sample as it would have been with no second camera', () => {
    const run = (withMirror: boolean): string[] => {
      const { real, own, mirror, draw } = stage();
      const { r, calls } = renderer();
      real.setWhole(true);
      const out: string[] = [];
      for (const [frame, share] of [[0, 0], [0, 0.25], [0, 0.5], [1, 0], [1, 0.25]] as const) {
        sampleShare.value = share;
        real.setTime(2 + frame / 30 + share / 100);
        if (withMirror) draw(r, mirror);
        const at = calls.length;
        draw(r, own);
        out.push(told(calls.slice(at), real.stats));
        if (withMirror) draw(r, mirror);
      }
      return out;
    };
    expect(run(true)).toEqual(run(false));
  });

  it('draws nothing while there is nothing in hand, and says when the pictures of a sample are in hand', () => {
    const { real, own, mirror, draw } = stage();
    const { r, calls } = renderer();
    real.setWhole(true);
    real.setTime(0);
    // Before the first own draw: nothing sent to the card, no picture whole. Nothing is asked of the renderer.
    draw(r, mirror);
    expect(calls).toEqual([]);
    expect(real.stats.pictured).toBe(false);
    draw(r, own);
    expect(real.stats.pictured).toBe(true);
    draw(r, mirror);
    expect(real.stats.pictured).toBe(true);
    // The scene sets the clock before every sample: from there to the own draw the pictures in hand are the last one's.
    real.setTime(1 / 30);
    expect(real.stats.pictured).toBe(false);
    draw(r, own);
    expect(real.stats.pictured).toBe(true);
  });
});

// Row 111 (the lead's word of Dec 13, 7:00 AM MT): the scene's ready() waits for this word, so the preloader lifts
// on a tree that carries its balls.
describe('the word that the real balls are first drawn', () => {
  afterEach(() => { sampleShare.value = 0; });
  const settled = async (p: Promise<unknown>): Promise<boolean> => {
    let over = false;
    void p.then(() => (over = true));
    for (let i = 0; i < 20; i++) await Promise.resolve();
    return over;
  };

  it('is over in the live app\'s twelfth frame where the widest ball takes a picture of its own: the balls are drawn from the sixth, and the word waits for the own picture', async () => {
    // A page just opened: no picture of the room is kept from balls that hung before.
    disposePictures();
    const { real, own, draw } = stage();
    const { r } = renderer();
    expect(real.firstDrawn).not.toBeNull();
    real.setWhole(false);
    for (let f = 0; f < 11; f += 1) {
      real.setTime(f / 60);
      draw(r, own);
      // The shared picture is whole in the sixth frame and the balls are drawn from then on, all from that picture.
      expect(real.stats.drawn, `frame ${f}`).toBe(f >= 5);
      expect(real.stats.own, `frame ${f}`).toBe(-1);
      expect(await settled(real.firstDrawn!), `frame ${f}`).toBe(false);
    }
    real.setTime(11 / 60);
    draw(r, own);
    expect(real.stats.taken).toEqual([1, 1]);
    expect(real.stats.own).toBe(1);
    expect(await settled(real.firstDrawn!)).toBe(true);
    real.dispose();
    // Balls hung after them read the shared picture that is kept: they are drawn in their first frame, and their
    // word waits for the widest one's own picture again.
    const next = stage();
    next.real.setWhole(false);
    next.real.setTime(1);
    next.draw(r, next.own);
    expect(next.real.stats.drawn).toBe(true);
    expect(await settled(next.real.firstDrawn!)).toBe(false);
    next.real.dispose();
  });

  it('is over in the live app\'s sixth frame where no ball takes a picture of its own: none wide enough, or a level that takes none', async () => {
    for (const how of ['far', 'low'] as const) {
      disposePictures();
      const { real, own, draw } = stage();
      const { r } = renderer();
      if (how === 'far') {
        own.position.set(0, 1, 6);
        own.updateMatrixWorld(true);
      } else real.setQuality('low');
      real.setWhole(false);
      for (let f = 0; f < 5; f += 1) {
        real.setTime(f / 60);
        draw(r, own);
        expect(real.stats.drawn, `${how}, frame ${f}`).toBe(false);
        expect(await settled(real.firstDrawn!), `${how}, frame ${f}`).toBe(false);
      }
      real.setTime(5 / 60);
      draw(r, own);
      expect(real.stats.drawn, how).toBe(true);
      expect(real.stats.taken, how).toEqual([1, 0]);
      expect(await settled(real.firstDrawn!), how).toBe(true);
      real.dispose();
    }
  });

  it('is over in a frame drawn whole, which draws them at once', async () => {
    const { real, own, draw } = stage();
    const { r } = renderer();
    real.setWhole(true);
    real.setTime(0);
    draw(r, own);
    expect(await settled(real.firstDrawn!)).toBe(true);
    real.dispose();
  });

  it('is over when the balls are let go undrawn, and is not there at all where there is no ball', async () => {
    disposePictures();
    const { real } = stage();
    expect(await settled(real.firstDrawn!)).toBe(false);
    real.dispose();
    expect(await settled(real.firstDrawn!)).toBe(true);
    const none = buildRealBalls([], { crown: null, pictureAt: [0, 1, 0], space: boxSpace('test', [-3, 0, -3], [3, 3, 3]) });
    expect(none.firstDrawn).toBeNull();
    none.dispose();
  });
});
