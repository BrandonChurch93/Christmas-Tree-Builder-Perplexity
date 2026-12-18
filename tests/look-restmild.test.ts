// The milder smoothing at rest alone (decision (1199), point 4): the look word `restmild`, a trial that is off and
// outside the word all. Under all at Low the milder rule makes a slow turn crawl near twice as much, so a moving
// frame keeps the rule it has; a resting frame of one sample takes the milder rule by the share the fir's lift has
// come in by. The fir writes that share on every frame it draws (scene.userData.frameRestShare): 0 in a move, in a
// kept frame and in a frame no loop marked, so no film frame and no still takes it.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook, setLookDetail } from '../src/core/lookSettings';
import { sampleShare } from '../src/core/samplePattern';
import { buildFirShoots, buildFraserTwigs, needlesEaseClock } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';

const F = lookSettings.fraser;
const S = lookSettings.smooth;
const LOW = config.levels.low.maxTriangles / config.levels.high.maxTriangles;
const pageClock = needlesEaseClock.now;
afterEach(() => {
  sampleShare.value = 0;
  needlesEaseClock.now = pageClock;
  lookFromAddress('');
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL, 'restmild'] as const) setLook(word, false);
  setLookDetail(1);
});

/** A fir under the word all (the word restlift on or off), drawn by hand for a phone of 390 by 844 at ratio 1.25. */
const harness = (lift: boolean) => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const) setLook(word, word !== 'restlift' || lift);
  const tree = growTree('fraser', 7.5, config.seed);
  const built = buildFraserTwigs(tree, config.seed);
  built.mesh.updateMatrixWorld(true);
  built.setDetail(LOW);
  const info = { autoReset: false, render: { triangles: 0 } };
  const renderer = {
    info,
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(488, 1055),
    getContextAttributes: () => ({ antialias: false }),
    render: () => undefined,
    renderBufferDirect: () => undefined,
  } as unknown as THREE.WebGLRenderer;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60.451, 488 / 1055, 0.05, 60);
  camera.position.set(0, 1.25, 0.9);
  camera.lookAt(0, 1.25, 0);
  camera.updateMatrixWorld(true);
  camera.userData.frameOwn = true;
  const frame = (mark: 'move' | 'rest' | 'kept' | null): unknown => {
    sampleShare.value = 0;
    delete scene.userData.frameKept;
    delete scene.userData.frameRest;
    if (mark === 'kept') scene.userData.frameKept = true;
    else if (mark !== null) scene.userData.frameRest = mark;
    built.mesh.onBeforeRender(renderer, scene, camera, built.mesh.geometry, built.mesh.material as THREE.Material, null as never);
    info.render.triangles = 100000;
    (scene.onAfterRender as unknown as (r: THREE.WebGLRenderer, s: THREE.Scene, c: THREE.Camera) => void)(renderer, scene, camera);
    return scene.userData.frameRestShare;
  };
  return { frame, renderer, scene, camera, dispose: (): void => built.dispose() };
};
/** The clock the eased stop reads, by hand. */
const clock = (): { at: (ms: number) => void } => {
  let now = 1000;
  needlesEaseClock.now = () => now;
  return { at: (ms) => { now = 1000 + ms; } };
};

describe('the milder smoothing at rest alone: the word restmild (decision (1199), point 4)', () => {
  it('is a trial that is off and outside the word all: on by its own name alone', () => {
    expect(LOOK_TRIALS).toContain('restmild');
    expect(LOOK_KEPT).not.toContain('restmild');
    expect(LOOK_WITH_ALL).not.toContain('restmild');
    expect(lookOn('restmild')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('restmild')).toBe(false);
    lookFromAddress('?look=all,restmild');
    expect(lookOn('restmild')).toBe(true);
  });

  it('leaves the rule as it is without the word, at every share of a rest', () => {
    lookFromAddress('?look=all');
    setLookDetail(LOW);
    for (const share of [0, 0.2, 0.6, 1]) expect(S.ruleAt(share)).toEqual([S.own.from, S.own.share, S.own.span]);
    expect([S.from, S.share, S.span]).toEqual([S.own.from, S.own.share, S.own.span]);
  });

  it('with the word, keeps the rule of the move at share 0 and comes to the milder rule by the share', () => {
    lookFromAddress('?look=all,restmild');
    setLookDetail(LOW);
    // A move, a kept frame and a frame no loop marked carry share 0: the rule as it rides, to the bit.
    expect(S.ruleAt(0)).toEqual([S.own.from, S.own.share, S.own.span]);
    expect(S.ruleAt(1)).toEqual([S.mild.from, S.mild.share, S.mild.span]);
    const half = S.ruleAt(0.5);
    expect(half[0]).toBeCloseTo((S.own.from + S.mild.from) / 2, 12);
    expect(half[1]).toBeCloseTo((S.own.share + S.mild.share) / 2, 12);
    expect(half[2]).toBeCloseTo((S.own.span + S.mild.span) / 2, 12);
    // A share out of range is held to its ends.
    expect(S.ruleAt(-1)).toEqual(S.ruleAt(0));
    expect(S.ruleAt(2)).toEqual(S.ruleAt(1));
    // The getters a frame without a share reads are not moved by the word.
    expect([S.from, S.share, S.span]).toEqual([S.own.from, S.own.share, S.own.span]);
  });

  it('changes nothing where the milder rule stands already (High under the word all)', () => {
    lookFromAddress('?look=all,restmild');
    setLookDetail(1);
    expect(S.mildOn).toBe(true);
    for (const share of [0, 0.5, 1]) expect(S.ruleAt(share)).toEqual([S.mild.from, S.mild.share, S.mild.span]);
  });

  it('has the fir write the rest share on every frame: 0 in a move, the coming\'s share at rest, 0 again from the first moving frame', () => {
    const t = clock();
    const h = harness(true);
    expect(h.frame('move')).toBe(0);
    // The rest's first frame is the fir of the move still.
    expect(h.frame('rest')).toBe(0);
    t.at(F.needlesEase.ms / 2);
    const coming = h.frame('rest') as number;
    expect(coming).toBeGreaterThan(0);
    expect(coming).toBeLessThan(1);
    t.at(F.needlesEase.ms + 1);
    expect(h.frame('rest')).toBe(1);
    // A room's greens, made by the same maker and drawn after the fir, leave the share as the fir wrote it.
    const list = new Float32Array(3 * TWIG_FLOATS);
    for (let k = 0; k < 3; k += 1) list.set([0.4 + 0.05 * k, 1.2, 0.2, 1, 0, 0, 0.12], k * TWIG_FLOATS);
    const greens = buildFirShoots(list)!;
    greens.mesh.updateMatrixWorld(true);
    greens.mesh.onBeforeRender(h.renderer, h.scene, h.camera, greens.mesh.geometry, greens.mesh.material as THREE.Material, null as never);
    expect(h.scene.userData.frameRestShare).toBe(1);
    greens.dispose();
    for (let k = 0; k < 6; k += 1) {
      t.at(F.needlesEase.ms + 20 + k * 16);
      expect(h.frame('move'), `move frame ${k}`).toBe(0);
    }
    h.dispose();
  });

  it('has a kept frame, a frame no loop marked and a fir without the lift say 0, so no film frame and no still takes it', () => {
    const t = clock();
    const h = harness(true);
    h.frame('rest');
    t.at(F.needlesEase.ms + 1);
    expect(h.frame('rest')).toBe(1);
    // A kept frame straight after a full rest: nothing left standing.
    expect(h.frame('kept')).toBe(0);
    expect(h.frame(null)).toBe(0);
    h.dispose();
    const off = harness(false);
    off.frame('rest');
    t.at(3 * F.needlesEase.ms);
    expect(off.frame('rest')).toBe(0);
    off.dispose();
  });

  it('is read by the renderer from the scene in the frame it smooths, after the scene is drawn', () => {
    const text = readFileSync(new URL('../src/core/renderer.ts', import.meta.url), 'utf8');
    const drawn = text.indexOf('gl.render(src.scene, cam)');
    const read = text.indexOf('src.scene.userData.frameRestShare');
    expect(drawn).toBeGreaterThan(0);
    expect(read).toBeGreaterThan(drawn);
    expect(text).toContain("smooth.ruleAt(typeof restShare === 'number' ? restShare : 0)");
  });
});
