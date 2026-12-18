// THE NEARER NEEDLES LIFTED AT REST (decisions (1179), point 2, and (1182), point A): the look word `restlift`,
// kept under the word all (lookSettings.fraser.restLift). At the closest view the page's rule asks needles of
// thousands of shoots, and the caps of a move leave all but a few hundred as far cards. Held here: the word is a
// trial kept under all, the fifty-third; the cap's rule by the page's count against the level's bound (its numbers,
// that it falls at once and rises by two steps, that no count is no lift); that the sort takes the lift for the thin
// make alone, never under the level's own cap, and does not move the ask; and in the drawer, at a phone's closest
// lens at Low: a marked rest with a count draws every shoot the rule asks as needles, eased in from the fir as it
// rides; a moving frame, a kept frame, a frame no loop marked, a rest with no count and a rest of a page at its
// bound are drawn as without the word, list for list; a study, where one stands, is not moved by it; thinMost is
// not changed.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { sampleShare } from '../src/core/samplePattern';
import { buildFraserTwigs, LEVEL_CARD, LEVEL_THIN, needlesEaseClock, needlesSort, restLiftMost, restLiftOn, sortTwigs } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';

const F = lookSettings.fraser;
const L = F.restLift;
const LOW = config.levels.low.maxTriangles / config.levels.high.maxTriangles;
const pageClock = needlesEaseClock.now;
const thinMost = F.thinMost;
afterEach(() => {
  sampleShare.value = 0;
  needlesEaseClock.now = pageClock;
  needlesSort.every = false;
  (F as { thinMost: number }).thinMost = thinMost;
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const) setLook(word, false);
});

/**
 * A fir with the kept list (the word restlift on or off), drawn by hand as the renderer draws it for a phone of 390
 * by 844 at ratio 1.25 (or the rows given), the lens at the page's closest view. A frame is one sample, marked as
 * the page's loop marks it (or kept, or not marked); `counted` is what the renderer counted at its end (null: none).
 */
const harness = (lift: boolean, detail: number, rows = 1055, width = 488) => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const) setLook(word, word !== 'restlift' || lift);
  const tree = growTree('fraser', 7.5, config.seed);
  const built = buildFraserTwigs(tree, config.seed);
  built.mesh.updateMatrixWorld(true);
  built.setDetail(detail);
  const info = { autoReset: false, render: { triangles: 0 } };
  let needled = 0;
  let drawn: string[] = [];
  const renderer = {
    info,
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(width, rows),
    getContextAttributes: () => ({ antialias: false }),
    render: () => undefined,
    renderBufferDirect: (_c: unknown, _s: unknown, geometry: THREE.InstancedBufferGeometry, material: THREE.ShaderMaterial) => {
      if (geometry.instanceCount === 0) return;
      if (material.defines?.CARD === undefined) needled += geometry.instanceCount;
      drawn.push(`${geometry.instanceCount}:${geometry.drawRange.count}:${Object.keys(material.defines ?? {}).join('+')}`);
    },
  } as unknown as THREE.WebGLRenderer;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60.451, width / rows, 0.05, 60);
  camera.position.set(0, 1.25, 0.9);
  camera.lookAt(0, 1.25, 0);
  camera.updateMatrixWorld(true);
  camera.userData.frameOwn = true;
  const frame = (mark: 'move' | 'rest' | 'finest' | 'kept' | null, counted: number | null): number => {
    sampleShare.value = 0;
    needled = 0;
    drawn = [];
    if (mark === 'kept') scene.userData.frameKept = true;
    else if (mark !== null) scene.userData.frameRest = mark;
    built.mesh.onBeforeRender(renderer, scene, camera, built.mesh.geometry, built.mesh.material as THREE.Material, null as never);
    if (counted !== null) {
      info.render.triangles = counted;
      (scene.onAfterRender as unknown as (r: THREE.WebGLRenderer, s: THREE.Scene, c: THREE.Camera) => void)(renderer, scene, camera);
    }
    return needled;
  };
  return { frame, drawn: (): string => drawn.join(' '), camera, dispose: (): void => built.dispose() };
};
/** The clock the eased stop reads, by hand. */
const clock = (): { at: (ms: number) => void } => {
  let now = 1000;
  needlesEaseClock.now = () => now;
  return { at: (ms) => { now = 1000 + ms; } };
};

describe('the nearer needles lifted at rest: the word restlift', () => {
  it('is a trial kept under the word all, the fifty-third: on under ?look=all, off by ?look=all,-restlift', () => {
    expect(LOOK_TRIALS).toContain('restlift');
    expect(LOOK_KEPT).not.toContain('restlift');
    expect(LOOK_WITH_ALL).toHaveLength(53);
    expect(LOOK_WITH_ALL[52]).toBe('restlift');
    expect(lookOn('restlift')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('restlift')).toBe(true);
    expect(restLiftOn()).toBe(true);
    lookFromAddress('?look=all,-restlift');
    expect(lookOn('restlift')).toBe(false);
    expect(restLiftOn()).toBe(false);
    lookFromAddress('?look=restlift');
    expect(lookOn('restlift')).toBe(true);
  });

  it('caps by the page\'s count against the level\'s bound: in whole steps, falling at once, rising by two steps', () => {
    expect(L).toEqual({ most: 20000, spare: 20000, step: 50 });
    // Low's bound is its own in config/showcase.json: its detail times High's.
    expect(LOW * F.needlesFar.bound).toBeCloseTo(config.levels.low.maxTriangles, 6);
    // No count: no lift (the sort keeps the level's own cap).
    expect(restLiftMost({ page: null, extra: 53.5, standing: null }, LOW, false)).toBe(0);
    // A phone's page of 300,000 triangles at Low: (450,000 - 20,000 - 300,000) / 53.5 = 2,429 shoots, 2,400 in steps.
    expect(restLiftMost({ page: 300000, extra: 53.5, standing: null }, LOW, false)).toBe(2400);
    // With the added shoots drawn each make takes half the room.
    expect(restLiftMost({ page: 300000, extra: 53.5, standing: null }, LOW, true)).toBe(1200);
    // A page at its bound or over it: none.
    expect(restLiftMost({ page: 430000, extra: 53.5, standing: null }, LOW, false)).toBe(0);
    expect(restLiftMost({ page: 900000, extra: 53.5, standing: null }, LOW, false)).toBe(0);
    // An empty page: no more than `most`.
    expect(restLiftMost({ page: 0, extra: 1, standing: null }, 1, false)).toBe(L.most);
    // It falls at once, and rises only by two steps or more.
    expect(restLiftMost({ page: 300000, extra: 53.5, standing: 3000 }, LOW, false)).toBe(2400);
    expect(restLiftMost({ page: 300000, extra: 53.5, standing: 2350 }, LOW, false)).toBe(2350);
    expect(restLiftMost({ page: 300000, extra: 53.5, standing: 2300 }, LOW, false)).toBe(2400);
    // High's bound at High, and the level's share of it under High.
    expect(restLiftMost({ page: 1000000, extra: 53.5, standing: null }, 1, false)).toBe(Math.min(L.most, Math.floor((F.needlesFar.bound - 20000 - 1000000) / 53.5 / 50) * 50));
  });

  it('lifts the thin make alone in the sort, never under the level\'s own cap, and does not move the ask', () => {
    const tree = growTree('fraser', 7.5, config.seed);
    const n = tree.twigs.length / TWIG_FLOATS;
    const px = 905.4;
    const eye = [0, 1.25, 0.9] as const;
    const makes = (lift: number | null): { thin: number; card: number; finer: number; levels: Uint8Array } => {
      const levels = new Uint8Array(n);
      sortTwigs(tree.twigs, n, eye, px, levels, LOW, undefined, [1e9, 1e9], true, F.cardBelowPx, null, lift);
      let thin = 0;
      let card = 0;
      let finer = 0;
      for (let i = 0; i < n; i += 1) {
        if (levels[i] === LEVEL_THIN) thin += 1;
        else if (levels[i] === LEVEL_CARD) card += 1;
        else finer += 1;
      }
      return { thin, card, finer, levels };
    };
    const rides = makes(null);
    const own = Math.round(F.thinMost * (F.detailLeast + (1 - F.detailLeast) * LOW));
    expect(own).toBe(144);
    expect(rides.thin).toBe(own);
    // A lift under the level's own cap, and none, are the fir as it rides, shoot for shoot.
    expect([...makes(0).levels]).toEqual([...rides.levels]);
    expect([...makes(100).levels]).toEqual([...rides.levels]);
    // A lift of 1,000: a thousand thin shoots, the finer makes as they were, as many cards fewer.
    const lifted = makes(1000);
    expect(lifted.thin).toBe(1000);
    expect(lifted.finer).toBe(rides.finer);
    expect(lifted.card).toBe(rides.card - (1000 - own));
    // Out of reach: every shoot the rule asks as needles has them, and a shoot the rule asks as a card stays one.
    const all = makes(1e9);
    const held = F.thinMost;
    (F as { thinMost: number }).thinMost = 1e9;
    const asked = makes(null);
    (F as { thinMost: number }).thinMost = held;
    expect([...all.levels]).toEqual([...asked.levels]);
    expect(all.thin).toBeGreaterThan(lifted.thin);
    expect(all.card).toBeGreaterThan(0);
    expect(F.thinMost).toBe(380);
  });

  it('draws every asked shoot as needles in a marked rest with a count, eased in from the fir as it rides', () => {
    const t = clock();
    const h = harness(true, LOW);
    const moving = h.frame('move', 100000);
    const rode = h.drawn();
    expect(moving).toBe(182);
    // The rest's first frame: the eased stop begins, no shoot come in yet.
    expect(h.frame('rest', 100000)).toBe(moving);
    // Half way through the ease: some, not all.
    t.at(F.needlesEase.ms / 2);
    const half = h.frame('rest', 100000);
    // Whole after the ease, and it stays.
    t.at(F.needlesEase.ms + 1);
    const whole = h.frame('rest', 100000);
    expect(half).toBeGreaterThan(moving);
    expect(half).toBeLessThan(whole);
    expect(whole).toBeGreaterThan(20 * moving);
    t.at(5000);
    expect(h.frame('rest', 100000)).toBe(whole);
    // What it comes to is the rule's whole ask: the fir of a move with the thin cap out of reach.
    (F as { thinMost: number }).thinMost = 1e9;
    const asked = harness(false, LOW);
    expect(asked.frame('move', 100000)).toBe(whole);
    asked.dispose();
    (F as { thinMost: number }).thinMost = thinMost;
    // A move after it is the fir as it rides again, list for list.
    expect(h.frame('move', 100000)).toBe(moving);
    expect(h.drawn()).toBe(rode);
    h.dispose();
  });

  it('leaves a moving frame, a kept frame and a frame no loop marked as without the word, list for list', () => {
    clock().at(10000);
    const on = harness(true, LOW);
    const off = harness(false, LOW);
    for (const mark of ['move', 'kept', null, 'kept', 'move'] as const) {
      const a = on.frame(mark, 100000);
      const b = off.frame(mark, 100000);
      expect(a, String(mark)).toBe(b);
      expect(on.drawn(), String(mark)).toBe(off.drawn());
    }
    // And without the word a marked rest is the fir as it rides.
    const moving = off.frame('move', 100000);
    const rode = off.drawn();
    expect(off.frame('rest', 100000)).toBe(moving);
    expect(off.drawn()).toBe(rode);
    on.dispose();
    off.dispose();
  });

  it('lifts nothing with no count, nor on a page at its bound', () => {
    const t = clock();
    const h = harness(true, LOW);
    // No count: the renderer told nothing at the frame's end.
    const moving = h.frame('move', null);
    const rode = h.drawn();
    t.at(1000);
    expect(h.frame('rest', null)).toBe(moving);
    expect(h.drawn()).toBe(rode);
    // A page at Low's bound: no room.
    h.frame('move', config.levels.low.maxTriangles);
    t.at(2000);
    h.frame('rest', config.levels.low.maxTriangles);
    t.at(3000);
    expect(h.frame('rest', config.levels.low.maxTriangles)).toBe(moving);
    expect(h.drawn()).toBe(rode);
    h.dispose();
  });

  it('lifts a desk of 1,080 rows at High at rest, by the mark rest and by the mark finest, and leaves a study alone', () => {
    const t = clock();
    for (const mark of ['rest', 'finest'] as const) {
      const h = harness(true, 1, 1080, 1920);
      h.camera.fov = 34.508;
      h.camera.aspect = 1920 / 1080;
      h.camera.updateProjectionMatrix();
      t.at(0);
      const moving = h.frame('move', 600000);
      h.frame(mark, 600000);
      t.at(F.needlesEase.ms + 1);
      expect(h.frame(mark, 600000), mark).toBeGreaterThan(5 * moving);
      h.dispose();
    }
    // A picture of 2,160 rows at High: the study stands at rest, and the word moves nothing of it.
    const drawnAt = (lift: boolean): string => {
      const h = harness(lift, 1, 2160, 3840);
      h.camera.fov = 34.508;
      h.camera.aspect = 3840 / 2160;
      h.camera.updateProjectionMatrix();
      t.at(0);
      h.frame('move', 1000000);
      h.frame('rest', 1000000);
      t.at(F.needlesEase.ms + 1);
      h.frame('rest', 1000000);
      const told = h.drawn();
      h.dispose();
      return told;
    };
    expect(drawnAt(true)).toBe(drawnAt(false));
  });
});
