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
import { buildFirShoots, buildFraserTwigs, LEVEL_CARD, LEVEL_THIN, needlesEaseClock, needlesSort, restLiftGuard, restLiftGuarded, restLiftMost, restLiftOn, restLiftTook, sortTwigs } from '../src/world/tree/fraser';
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
  restLiftGuard.ceiling = null;
  restLiftGuard.slow = 0;
  restLiftGuard.halved = 0;
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL, 'liftunguarded', 'liftlow', 'needlelow', 'liftsmall'] as const) setLook(word, false);
});

/**
 * A fir with the kept list (the word restlift on or off), drawn by hand as the renderer draws it for a phone of 390
 * by 844 at ratio 1.25 (or the rows given), the lens at the page's closest view. A frame is one sample, marked as
 * the page's loop marks it (or kept, or not marked); `counted` is what the renderer counted at its end (null: none).
 */
const harness = (lift: boolean, detail: number, rows = 1055, width = 488, unguarded = false, low = true, small = true) => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const) setLook(word, word !== 'restlift' || lift);
  setLook('liftunguarded', unguarded);
  // Restated for the on state of the trial word liftlow (decision (1240), points C 1 and C 2): under High the thin
  // make as it rides and the lift at rest stand with that word alone. Every fir of the first block is drawn with it,
  // so every line there stands as it stood, at every level. The levels without the word: the last block of this file.
  setLook('liftlow', low);
  // Restated for the on state of the trial word liftsmall (decisions (1240), point C 7, and (1251), point C): in a
  // picture under the lift's least measure the lift stands with that word alone. Every fir of the blocks above the
  // last is drawn with it, so every line there stands as it stood. Pictures without the word: the last block.
  setLook('liftsmall', small);
  const tree = growTree('fraser', 7.5, config.seed);
  const built = buildFraserTwigs(tree, config.seed);
  built.mesh.updateMatrixWorld(true);
  built.setDetail(detail);
  const info = { autoReset: false, render: { triangles: 0 } };
  let needled = 0;
  let drawn: string[] = [];
  let grown: number[] = [];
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
      const bodyIn = material.uniforms.uBodyIn as { value: number } | undefined;
      if (bodyIn && material.defines?.CARD === undefined) grown.push(bodyIn.value);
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
    grown = [];
    if (mark === 'kept') scene.userData.frameKept = true;
    else if (mark !== null) scene.userData.frameRest = mark;
    built.mesh.onBeforeRender(renderer, scene, camera, built.mesh.geometry, built.mesh.material as THREE.Material, null as never);
    if (counted !== null) {
      info.render.triangles = counted;
      (scene.onAfterRender as unknown as (r: THREE.WebGLRenderer, s: THREE.Scene, c: THREE.Camera) => void)(renderer, scene, camera);
    }
    return needled;
  };
  return { frame, renderer, drawn: (): string => drawn.join(' '), grown: (): number[] => [...new Set(grown)], camera, scene, dispose: (): void => built.dispose() };
};
/** The clock the eased stop reads, by hand. */
const clock = (): { at: (ms: number) => void; now: () => number } => {
  let now = 1000;
  needlesEaseClock.now = () => now;
  return { at: (ms) => { now = 1000 + ms; }, now: () => now - 1000 };
};

describe('the nearer needles lifted at rest: the word restlift', () => {
  it('is a trial kept under the word all, the fifty-third: on under ?look=all, off by ?look=all,-restlift', () => {
    expect(LOOK_TRIALS).toContain('restlift');
    expect(LOOK_KEPT).not.toContain('restlift');
    expect(LOOK_WITH_ALL).toHaveLength(58);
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

  it('caps by the page\'s count against the lift\'s own bound, High\'s at every level: in whole steps, falling at once, rising by two steps', () => {
    // Restated by decision (1187), point A 1: the bound was the level's own (Low's 450,000), and the page as it
    // rides is over it at the closest view (554,266, drawn), so the lift stood at none there.
    expect(L).toEqual({ most: 6000, bound: 2600000, spare: 20000, step: 50, bar: 40, pause: 1000, pale: 1.6 });
    expect(L.bound).toBe(F.needlesFar.bound);
    expect(L.bound).toBe(config.levels.high.maxTriangles);
    // No count: no lift (the sort keeps the level's own cap).
    expect(restLiftMost({ page: null, extra: 53.5, standing: null }, false)).toBe(0);
    // A page of 2,450,000 triangles: (2,600,000 - 20,000 - 2,450,000) / 53.5 = 2,429 shoots, 2,400 in steps.
    expect(restLiftMost({ page: 2450000, extra: 53.5, standing: null }, false)).toBe(2400);
    // With the added shoots drawn each make takes half the room.
    expect(restLiftMost({ page: 2450000, extra: 53.5, standing: null }, true)).toBe(1200);
    // A page at the bound or over it: none.
    expect(restLiftMost({ page: 2580000, extra: 53.5, standing: null }, false)).toBe(0);
    expect(restLiftMost({ page: 3000000, extra: 53.5, standing: null }, false)).toBe(0);
    // A phone's page at Low at the closest view, as drawn (554,266; 1,798,166 with a mirror ball near): the whole ceiling.
    expect(restLiftMost({ page: 554266, extra: 53.5, standing: null }, true)).toBe(L.most);
    expect(restLiftMost({ page: 1798166, extra: 53.5, standing: null }, true)).toBe(L.most);
    // An empty page: no more than `most`; and no more than the ceiling the guard has left, down to none.
    expect(restLiftMost({ page: 0, extra: 1, standing: null }, false)).toBe(L.most);
    expect(restLiftMost({ page: 0, extra: 1, standing: null }, false, 1500)).toBe(1500);
    expect(restLiftMost({ page: 0, extra: 1, standing: null }, false, 0)).toBe(0);
    expect(restLiftMost({ page: 0, extra: 1, standing: null }, false, 1e9)).toBe(L.most);
    // It falls at once, and rises only by two steps or more.
    expect(restLiftMost({ page: 2450000, extra: 53.5, standing: 3000 }, false)).toBe(2400);
    expect(restLiftMost({ page: 2450000, extra: 53.5, standing: 2350 }, false)).toBe(2350);
    expect(restLiftMost({ page: 2450000, extra: 53.5, standing: 2300 }, false)).toBe(2400);
  });

  it('lifts the thin make alone in the sort, never under the level\'s own cap, and does not move the ask', () => {
    // Restated for the on state of the trial word liftlow (decision (1240), points C 1 and C 2): the sort is called
    // here by hand at Low, where the level's own thin cap stands with that word alone. Every line stands as it stood.
    setLook('liftlow', true);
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
    // Restated for the on state of the trial word needlelow (decision (1274), point 4): at Low the lighter make
    // rides with that word alone, so the word is named and every line below stands as it stood.
    setLook('needlelow', true);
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

  it('says in scene.userData.frameLifted whether the frame was drawn lifted: at rest from the first thin needle on, never in a move, a kept frame or with the word off', () => {
    const t = clock();
    const h = harness(true, LOW);
    const said = (): unknown => h.scene.userData.frameLifted;
    h.frame('move', 100000);
    expect(said()).toBe(false);
    // The rest's first frame is the fir of the move still: not lifted.
    h.frame('rest', 100000);
    expect(said()).toBe(false);
    // The coming: lifted from the first thin needle over the move's count.
    t.at(F.needlesEase.ms / 5);
    h.frame('rest', 100000);
    expect(said()).toBe(true);
    t.at(F.needlesEase.ms + 1);
    h.frame('rest', 100000);
    expect(said()).toBe(true);
    // The first frame of a move after a lifted rest says no, and so does each frame through the move
    // (decision (1192), point B 1 d): the word does not flicker.
    for (let k = 0; k < 12; k += 1) {
      t.at(F.needlesEase.ms + 20 + k * 16);
      h.frame('move', 100000);
      expect(said(), `move frame ${k}`).toBe(false);
    }
    // Through a standing rest it says yes on every frame once the needles are in.
    t.at(2000);
    h.frame('rest', 100000);
    for (let k = 1; k <= 12; k += 1) {
      t.at(2000 + F.needlesEase.ms + k * 16);
      h.frame('rest', 100000);
      expect(said(), `rest frame ${k}`).toBe(true);
    }
    // A kept frame and a move say no; the rest after it says yes again once the needles are in.
    h.frame('kept', 100000);
    expect(said()).toBe(false);
    h.frame('move', 100000);
    expect(said()).toBe(false);
    t.at(5000);
    h.frame('rest', 100000);
    t.at(6000);
    h.frame('rest', 100000);
    expect(said()).toBe(true);
    // A page at the lift's bound has no lift: no.
    h.frame('move', L.bound);
    t.at(7000);
    h.frame('rest', L.bound);
    t.at(8000);
    h.frame('rest', L.bound);
    expect(said()).toBe(false);
    // It is written in every frame, false too: a word left standing by another hand is put right, with no count too.
    h.scene.userData.frameLifted = true;
    h.frame('move', null);
    expect(said()).toBe(false);
    h.dispose();
    // With the lift's word off no frame says yes.
    const off = harness(false, LOW);
    for (const mark of ['move', 'rest', 'rest', 'kept', 'finest'] as const) {
      t.at(t.now() + 1000);
      off.frame(mark, 100000);
      expect(off.scene.userData.frameLifted === true, mark).toBe(false);
    }
    off.dispose();
  });

  it('keeps the word as the fir wrote it when a room\'s greens, made by the same maker, are drawn after the fir in the frame', () => {
    const t = clock();
    const h = harness(true, LOW);
    // A bough of a mantel: three shoots in the fir's frame, drawn after the fir as the room draws its greens.
    const list = new Float32Array(3 * TWIG_FLOATS);
    for (let k = 0; k < 3; k += 1) list.set([0.4 + 0.05 * k, 1.2, 0.2, 1, 0, 0, 0.12], k * TWIG_FLOATS);
    const greens = buildFirShoots(list)!;
    greens.mesh.updateMatrixWorld(true);
    const after = (): unknown => {
      greens.mesh.onBeforeRender(h.renderer, h.scene, h.camera, greens.mesh.geometry, greens.mesh.material as THREE.Material, null as never);
      return h.scene.userData.frameLifted;
    };
    h.frame('move', 100000);
    expect(after()).toBe(false);
    h.frame('rest', 100000);
    expect(after()).toBe(false);
    t.at(F.needlesEase.ms + 1);
    h.frame('rest', 100000);
    expect(h.scene.userData.frameLifted).toBe(true);
    // The greens write nothing: the lifted frame still says yes at the frame's end.
    expect(after()).toBe(true);
    t.at(F.needlesEase.ms + 20);
    h.frame('move', 100000);
    expect(after()).toBe(false);
    greens.dispose();
    h.dispose();
  });

  it('draws the lifted shoots with their body, in the paint of the move: the same fir grown finer (decision (1190), point B 3)', () => {
    const t = clock();
    const h = harness(true, LOW);
    h.frame('move', 100000);
    // A draw is told as count:range:defines; the thin make as it rides stops at its body's first index.
    const ranges = (): Set<string> => new Set(h.drawn().split(' ').filter((d) => !d.includes('CARD')).map((d) => d.split(':')[1]!));
    const rode = ranges();
    expect([...rode].some((r) => r !== 'Infinity')).toBe(true);
    // The body's growth (uBodyIn) is whole wherever no lift is coming.
    expect(h.grown()).toEqual([1]);
    h.frame('rest', 100000);
    // The rest's first frame is the fir of the move, range for range.
    expect(ranges()).toEqual(rode);
    expect(h.grown()).toEqual([1]);
    // The body grows out of the needles' feet by the coming's share: no shoot that stood through the move takes
    // its body in one frame.
    t.at(1);
    h.frame('rest', 100000);
    expect(h.grown()).toEqual([1 / F.needlesEase.ms]);
    t.at(F.needlesEase.ms / 5);
    h.frame('rest', 100000);
    const coming = ranges();
    expect(h.grown()).toEqual([0.2]);
    t.at(F.needlesEase.ms + 1);
    h.frame('rest', 100000);
    const whole = ranges();
    expect(h.grown()).toEqual([1]);
    // From the first shoot that comes in, each make that has a body draws it whole.
    expect(coming).toEqual(whole);
    expect(whole.has('Infinity')).toBe(true);
    expect(whole).not.toEqual(rode);
    // And the move after it is the fir as it rides again.
    h.frame('move', 100000);
    expect(ranges()).toEqual(rode);
    expect(h.grown()).toEqual([1]);
    h.dispose();
    // A study's body is whole in every frame of its own coming: the word moves nothing of it.
    const high = harness(true, 1, 2160, 3840);
    high.camera.fov = 34.508;
    high.camera.aspect = 3840 / 2160;
    high.camera.updateProjectionMatrix();
    t.at(10000);
    high.frame('move', 1000000);
    high.frame('rest', 1000000);
    t.at(10000 + F.needlesEase.ms / 2);
    high.frame('rest', 1000000);
    expect(high.grown()).toEqual([1]);
    high.dispose();
  });

  it('lifts nothing with no count, nor on a page at the lift\'s bound; a page over Low\'s own count is lifted', () => {
    const t = clock();
    const h = harness(true, LOW);
    // No count: the renderer told nothing at the frame's end.
    const moving = h.frame('move', null);
    const rode = h.drawn();
    t.at(1000);
    expect(h.frame('rest', null)).toBe(moving);
    expect(h.drawn()).toBe(rode);
    // A page at the lift's bound: no room.
    h.frame('move', L.bound);
    t.at(2000);
    h.frame('rest', L.bound);
    t.at(3000);
    expect(h.frame('rest', L.bound)).toBe(moving);
    expect(h.drawn()).toBe(rode);
    // A page over Low's own count, as the phone's closest view is drawn (554,266): lifted (decision (1187), point A 1).
    expect(554266).toBeGreaterThan(config.levels.low.maxTriangles);
    h.frame('move', 554266);
    t.at(4000);
    h.frame('rest', 554266);
    t.at(5000);
    expect(h.frame('rest', 554266)).toBeGreaterThan(20 * moving);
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

  describe('the guard by time (decision (1187), point A 2)', () => {
    it('halves the ceiling at the second slow frame in a row, from what stood or was drawn, down to none', () => {
      expect(restLiftGuarded()).toBe(true);
      expect(restLiftGuard).toEqual({ ceiling: null, slow: 0, halved: 0 });
      // One slow frame: not yet. A frame in time ends the row.
      restLiftTook(50, 6000, 4000);
      expect(restLiftGuard).toEqual({ ceiling: null, slow: 1, halved: 0 });
      restLiftTook(33.4, 6000, 4000);
      expect(restLiftGuard).toEqual({ ceiling: null, slow: 0, halved: 0 });
      // 40 ms is the bar: 30 frames a second pass, 20 do not.
      restLiftTook(40, 6000, 4000);
      restLiftTook(40, 6000, 4000);
      expect(restLiftGuard.halved).toBe(0);
      // A page set aside says nothing, and does not end the row.
      restLiftTook(50, 6000, 4000);
      restLiftTook(L.pause + 1, 6000, 4000);
      expect(restLiftGuard.slow).toBe(1);
      // The second slow one in a row: half of the least of the ceiling, the cap that stood and the shoots drawn.
      expect(restLiftTook(41, 6000, 4000)).toBe(true);
      expect(restLiftGuard).toEqual({ ceiling: 2000, slow: 0, halved: 1 });
      expect(restLiftTook(41, 2000, 4000)).toBe(false);
      expect(restLiftTook(20, 2000, 4000)).toBe(false);
      // Again and again, down to none, and it stays there.
      const seen: number[] = [];
      for (let k = 0; k < 12; k += 1) {
        restLiftTook(50, restLiftGuard.ceiling!, 2 * restLiftGuard.ceiling!);
        restLiftTook(50, restLiftGuard.ceiling!, 2 * restLiftGuard.ceiling!);
        seen.push(restLiftGuard.ceiling!);
      }
      expect(seen.slice(0, 6)).toEqual([1000, 500, 250, 100, 50, 0]);
      expect(seen.slice(6).every((c) => c === 0)).toBe(true);
    });

    it('lets a fir that draws its lifted rest in time keep the lift, and takes it from one that does not, for the visit', () => {
      const t = clock();
      const quick = harness(true, LOW);
      const moving = quick.frame('move', 554266);
      quick.frame('rest', 554266);
      t.at(F.needlesEase.ms + 1);
      const whole = quick.frame('rest', 554266);
      expect(whole).toBeGreaterThan(20 * moving);
      // Thirty frames a second for two seconds: all of it stays.
      for (let k = 1; k <= 60; k += 1) {
        t.at(F.needlesEase.ms + 1 + k * 33.4);
        expect(quick.frame('rest', 554266)).toBe(whole);
      }
      expect(restLiftGuard).toEqual({ ceiling: null, slow: 0, halved: 0 });
      // Twenty frames a second: the guard halves the ceiling at the second slow frame, once a rest, and the fir
      // keeps what it draws until the view moves (decision (1189), point C 3 c): no needle goes while the view stands.
      let at = F.needlesEase.ms + 1 + 60 * 33.4;
      const rests: number[] = [whole];
      for (let round = 0; round < 12 && rests[rests.length - 1] !== moving; round += 1) {
        const before = rests[rests.length - 1]!;
        const halved = restLiftGuard.halved;
        for (let k = 0; k < 20; k += 1) {
          t.at((at += 50));
          expect(quick.frame('rest', 554266), `round ${round}, frame ${k}`).toBe(before);
          expect(quick.scene.userData.frameLifted, `round ${round}, frame ${k}`).toBe(true);
        }
        // Judged once in the rest, however long it stands.
        expect(restLiftGuard.halved).toBe(halved + 1);
        // The move is the fir as it rides; the rest after it is under the lower ceiling, eased in as any.
        t.at((at += 50));
        expect(quick.frame('move', 554266)).toBe(moving);
        t.at((at += 50));
        expect(quick.frame('rest', 554266)).toBe(moving);
        t.at((at += F.needlesEase.ms + 1));
        rests.push(quick.frame('rest', 554266));
      }
      expect(rests[rests.length - 1]).toBe(moving);
      // The word of the frame says no once the guard has taken the lift away (decision (1192), point B 2).
      expect(quick.scene.userData.frameLifted).toBe(false);
      for (let k = 1; k < rests.length; k += 1) expect(rests[k]).toBeLessThan(rests[k - 1]!);
      // A ceiling under the level's own cap of a move (144 at Low) is the fir as it rides already.
      expect(restLiftGuard.ceiling).toBeLessThanOrEqual(144);
      expect(rests.length).toBeLessThanOrEqual(8);
      // It stays for the visit: after a move, and for a fir made anew.
      const ceiling = restLiftGuard.ceiling;
      quick.frame('move', 554266);
      t.at((at += 10000));
      quick.frame('rest', 554266);
      t.at((at += 1000));
      expect(quick.frame('rest', 554266)).toBe(moving);
      quick.dispose();
      const anew = harness(true, LOW);
      anew.frame('move', 554266);
      t.at((at += 10000));
      anew.frame('rest', 554266);
      t.at((at += 1000));
      expect(anew.frame('rest', 554266)).toBe(moving);
      expect(restLiftGuard.ceiling).toBe(ceiling);
      anew.dispose();
    });

    it('does not count the frames that sort the lists anew (the eased stop), nor a move between two slow frames', () => {
      const t = clock();
      const h = harness(true, LOW);
      const moving = h.frame('move', 554266);
      // The eased stop, 60 ms a frame: every frame sorts anew, none is counted.
      for (let k = 0; k * 60 <= F.needlesEase.ms + 60; k += 1) {
        t.at(k * 60);
        h.frame('rest', 554266);
      }
      expect(restLiftGuard).toEqual({ ceiling: null, slow: 0, halved: 0 });
      // One slow standing frame, then a move, then the same again: never two in a row.
      let at = F.needlesEase.ms + 120;
      for (let round = 0; round < 4; round += 1) {
        t.at((at += 60));
        const whole = h.frame('rest', 554266);
        expect(whole).toBeGreaterThan(20 * moving);
        expect(restLiftGuard.slow).toBe(0);
        t.at((at += 60));
        expect(h.frame('move', 554266)).toBe(moving);
        expect(restLiftGuard.slow).toBe(1);
        t.at((at += 60));
        h.frame('move', 554266);
        expect(restLiftGuard.slow).toBe(0);
        h.frame('rest', 554266);
        t.at((at += F.needlesEase.ms + 1));
        h.frame('rest', 554266);
      }
      expect(restLiftGuard.halved).toBe(0);
      h.dispose();
    });

    it('is held off by the trial word liftunguarded, off and outside the word all: a proof on a slow card keeps the lift', () => {
      expect(LOOK_TRIALS).toContain('liftunguarded');
      expect(LOOK_WITH_ALL).not.toContain('liftunguarded');
      expect(LOOK_KEPT).not.toContain('liftunguarded');
      lookFromAddress('?look=all');
      expect(lookOn('liftunguarded')).toBe(false);
      expect(restLiftGuarded()).toBe(true);
      lookFromAddress('?look=all,liftunguarded');
      expect(restLiftGuarded()).toBe(false);
      const t = clock();
      const h = harness(true, LOW, 1055, 488, true);
      const moving = h.frame('move', 554266);
      h.frame('rest', 554266);
      t.at(F.needlesEase.ms + 1);
      const whole = h.frame('rest', 554266);
      expect(whole).toBeGreaterThan(20 * moving);
      for (let k = 1; k <= 30; k += 1) {
        t.at(F.needlesEase.ms + 1 + k * 900);
        expect(h.frame('rest', 554266)).toBe(whole);
      }
      expect(restLiftGuard).toEqual({ ceiling: null, slow: 0, halved: 0 });
      h.dispose();
    });
  });
});

// THE THIN MAKE AT HIGH ALONE (decisions (1228), point B 2, (1239), point C 5, and (1240), points C 1 and C 2): the
// fir as the page draws it by default, the trial word liftlow off.
describe('the thin make at High alone: the trial word liftlow', () => {
  const MEDIUM = config.levels.medium.maxTriangles / config.levels.high.maxTriangles;
  const keep = (detail: number): number => F.detailLeast + (1 - F.detailLeast) * detail;

  it('is a trial, off and outside the word all; the levels under High ask less than the setting, High asks it', () => {
    expect(LOOK_TRIALS).toContain('liftlow');
    expect(LOOK_WITH_ALL).not.toContain('liftlow');
    expect(LOOK_KEPT).not.toContain('liftlow');
    lookFromAddress('?look=all');
    expect(lookOn('liftlow')).toBe(false);
    lookFromAddress('?look=all,liftlow');
    expect(lookOn('liftlow')).toBe(true);
    expect(F.thinFromDetail).toBe(1);
    expect(LOW).toBeLessThan(F.thinFromDetail);
    expect(MEDIUM).toBeLessThan(F.thinFromDetail);
    expect(config.levels.high.maxTriangles / config.levels.high.maxTriangles).toBe(F.thinFromDetail);
  });

  it('draws no shoot in the thin make as it rides and lifts none at rest at Low and at Medium; the word gives both back', () => {
    for (const detail of [LOW, MEDIUM]) {
      const t = clock();
      const off = harness(true, detail, 1055, 488, false, false);
      const moving = off.frame('move', 554266);
      const rode = off.drawn();
      expect(off.scene.userData.frameLifted).toBe(false);
      t.at(1000);
      expect(off.frame('rest', 554266)).toBe(moving);
      expect(off.scene.userData.frameLifted).toBe(false);
      t.at(9000);
      expect(off.frame('rest', 554266)).toBe(moving);
      expect(off.drawn()).toBe(rode);
      expect(off.scene.userData.frameLifted).toBe(false);
      off.dispose();
      // With the word: the level's own thin cap rides again, to the shoot, and the rest is lifted.
      const on = harness(true, detail, 1055, 488, false, true);
      // (Its own shoots by thinMost, and at Medium the added ones by their third cap; Low draws no added shoot.)
      const added = detail === LOW ? 0 : Math.round(F.twiglet.caps[2] * keep(detail));
      expect(on.frame('move', 554266) - moving).toBe(Math.round(F.thinMost * keep(detail)) + added);
      t.at(10000);
      on.frame('rest', 554266);
      t.at(19000);
      expect(on.frame('rest', 554266)).toBeGreaterThan(20 * Math.max(1, moving));
      expect(on.scene.userData.frameLifted).toBe(true);
      on.dispose();
    }
  }, 240000);

  it('leaves High as it was, moving, at rest and in a kept frame: no film frame takes it and no pin moves', () => {
    const drawnBy = (low: boolean): string[] => {
      const t = clock();
      const h = harness(true, 1, 1080, 1920, false, low);
      h.camera.fov = 34.508;
      h.camera.updateProjectionMatrix();
      const out: string[] = [];
      out.push(`${h.frame('move', 554266)} ${h.drawn()}`);
      t.at(1000);
      h.frame('rest', 554266);
      t.at(9000);
      out.push(`${h.frame('rest', 554266)} ${h.drawn()} ${String(h.scene.userData.frameLifted)}`);
      out.push(`${h.frame('kept', null)} ${h.drawn()}`);
      h.dispose();
      return out;
    };
    const without = drawnBy(false);
    expect(Number(without[0]!.split(' ')[0])).toBeGreaterThan(0);
    expect(without).toEqual(drawnBy(true));
  }, 240000);

  it('ranks no shoot thin in the sort under High, and every shoot the word ranks thin is a far card without it', () => {
    const tree = growTree('fraser', 7.5, config.seed);
    const count = tree.twigs.length / TWIG_FLOATS;
    const eye = [0, 1.25, 0.9] as const;
    const levelsOf = (detail: number, word: boolean, lift: number | null = null): Uint8Array => {
      setLook('liftlow', word);
      const out = new Uint8Array(count);
      sortTwigs(tree.twigs, count, eye, 905.4, out, detail, undefined, [1e9, 1e9], true, F.cardBelowPx, null, lift);
      return out;
    };
    for (const detail of [LOW, MEDIUM]) {
      const off = levelsOf(detail, false);
      const on = levelsOf(detail, true);
      let thin = 0;
      let other = 0;
      for (let i = 0; i < count; i += 1) {
        if (off[i] === LEVEL_THIN) thin += 1;
        if (on[i] === LEVEL_THIN) expect(off[i]).toBe(LEVEL_CARD);
        else if (on[i] !== off[i]) other += 1;
      }
      expect(thin).toBe(0);
      expect(other).toBe(0);
      expect(on.filter((l) => l === LEVEL_THIN).length).toBe(Math.round(F.thinMost * keep(detail)));
    }
    expect([...levelsOf(1, false)]).toEqual([...levelsOf(1, true)]);
  }, 240000);
});

describe('the lift in a small picture: the trial word liftsmall', () => {
  /** The lens of a phone's picture 390 by 844 at the nearest view, as drawn Dec 18: 654 dots to a metre at one metre. */
  const PHONE_FOV = (2 * Math.atan(844 / (2 * 654)) * 180) / Math.PI;
  /** The desk's lens: 1,449 dots to a metre at one metre in a picture of 900 rows. */
  const DESK_FOV = 34.508;
  const measure = (camera: THREE.PerspectiveCamera, rows: number): number => (rows * camera.projectionMatrix.elements[5]!) / 2;
  const drawnBy = (rows: number, width: number, fov: number, small: boolean): { px: number; moving: number; rest: number; lifted: boolean; rode: string; rested: string; kept: string } => {
    const t = clock();
    const h = harness(true, 1, rows, width, false, false, small);
    h.camera.fov = fov;
    h.camera.updateProjectionMatrix();
    const px = measure(h.camera, rows);
    const moving = h.frame('move', 554266);
    const rode = h.drawn();
    t.at(1000);
    h.frame('rest', 554266);
    t.at(9000);
    const rest = h.frame('rest', 554266);
    const rested = h.drawn();
    const lifted = h.scene.userData.frameLifted === true;
    const kept = `${h.frame('kept', null)} ${h.drawn()}`;
    h.dispose();
    return { px, moving, rest, lifted, rode, rested, kept };
  };

  it('is a trial, off and outside the word all; the bound stands above every picture the lift could stand in', () => {
    expect(LOOK_TRIALS).toContain('liftsmall');
    expect(LOOK_WITH_ALL).not.toContain('liftsmall');
    expect(LOOK_KEPT).not.toContain('liftsmall');
    lookFromAddress('?look=all');
    expect(lookOn('liftsmall')).toBe(false);
    lookFromAddress('?look=all,liftsmall');
    expect(lookOn('liftsmall')).toBe(true);
    expect(F.liftFromPx).toBe(1000000);
    const lens = new THREE.PerspectiveCamera(PHONE_FOV, 390 / 844, 0.05, 60);
    expect(Math.round(measure(lens, 844))).toBe(654);
    expect(Math.round(measure(lens, 1688))).toBe(1308);
    expect(measure(lens, 1688)).toBeLessThan(F.liftFromPx);
    const desk = new THREE.PerspectiveCamera(DESK_FOV, 1440 / 900, 0.05, 60);
    expect(Math.round(measure(desk, 900))).toBe(1449);
    expect(Math.round(measure(desk, 1080))).toBe(1739);
    // The tallest picture the lift could stand in: one row under the study's own bound.
    expect(Math.round(measure(desk, F.needlesFar.rows - 1))).toBe(2896);
    expect(measure(desk, F.needlesFar.rows - 1)).toBeLessThan(F.liftFromPx);
  });

  it('lifts nothing at High in a phone\'s picture at ratio 1 and at ratio 2: the rest is the move; the word gives the lift back', () => {
    for (const ratio of [1, 2]) {
      const off = drawnBy(844 * ratio, 390 * ratio, PHONE_FOV, false);
      expect(off.px).toBeLessThan(F.liftFromPx);
      expect(off.moving).toBeGreaterThan(0);
      expect(off.rest).toBe(off.moving);
      expect(off.rested).toBe(off.rode);
      expect(off.lifted).toBe(false);
      const on = drawnBy(844 * ratio, 390 * ratio, PHONE_FOV, true);
      expect(on.moving).toBe(off.moving);
      expect(on.rode).toBe(off.rode);
      expect(on.rest).toBeGreaterThan(on.moving);
      expect(on.lifted).toBe(true);
      // A kept frame has no lift either way: no film frame takes the word.
      expect(on.kept).toBe(off.kept);
    }
  }, 480000);

  // Restated by decision (1300), point 3: 1920 by 1080 (measure 1,739) left this test for the next one, where the
  // rest takes the body alone; every line stands as it stood for 1440 by 900, which is under the body's measures.
  it('lifts nothing at High at a desk of 1440 by 900 either: the rest is the move; the word gives the lift back', () => {
    for (const [rows, width] of [[900, 1440]] as const) {
      const off = drawnBy(rows, width, DESK_FOV, false);
      expect(off.px).toBeLessThan(F.liftFromPx);
      expect(off.moving).toBeGreaterThan(0);
      expect(off.rest).toBe(off.moving);
      expect(off.rested).toBe(off.rode);
      expect(off.lifted).toBe(false);
      const on = drawnBy(rows, width, DESK_FOV, true);
      expect(on.moving).toBe(off.moving);
      expect(on.rode).toBe(off.rode);
      expect(on.rest).toBeGreaterThan(on.moving);
      expect(on.lifted).toBe(true);
      expect(on.kept).toBe(off.kept);
    }
  }, 480000);

  it('the body at rest alone (decisions (1300), point 3, and (1306), points 2 and 3): at High from 1,739 to 2,318 the rest draws the shoots of the move, each thin one with its body; no card becomes a shoot', () => {
    const B = F.restBody;
    expect(B).toEqual({ fromPx: 1738, toPx: 2319, most: 0 });
    // The whole lift stays off by default, its number and its word as they were.
    expect(F.liftFromPx).toBe(1000000);
    expect(lookOn('liftsmall')).toBe(false);
    /** The shoots of each batch drawn, in the order drawn; and what each batch draws of its geometry. */
    const shoots = (drawn: string): string => drawn.split(' ').map((d) => d.split(':')[0]).join(' ');
    const reach = (drawn: string): string => drawn.split(' ').map((d) => d.split(':')[1]).join(' ');
    for (const [rows, width] of [[1080, 1920], [1440, 2560]] as const) {
      const body = drawnBy(rows, width, DESK_FOV, false);
      expect(body.px).toBeGreaterThan(B.fromPx);
      expect(body.px).toBeLessThan(B.toPx);
      expect(body.moving).toBeGreaterThan(0);
      // Thin at rest equals thin in the move: the same shoots in the same makes, batch for batch.
      expect(body.rest).toBe(body.moving);
      expect(shoots(body.rested)).toBe(shoots(body.rode));
      // Bodied: the thin batches draw past their needles as they ride, and the frame is marked for the meter.
      expect(reach(body.rested)).not.toBe(reach(body.rode));
      expect(body.lifted).toBe(true);
      // Without it (fromPx above toPx: the one line that turns it off) the rest is the move, as at 2b2358d7.
      const stood = B.fromPx;
      try {
        (B as { fromPx: number }).fromPx = B.toPx + 1;
        const none = drawnBy(rows, width, DESK_FOV, false);
        expect(none.moving).toBe(body.moving);
        expect(none.rode).toBe(body.rode);
        expect(none.rest).toBe(none.moving);
        expect(none.rested).toBe(none.rode);
        expect(none.lifted).toBe(false);
        // A move and a kept frame (a film's, a capture's) have none of it: the same with it and without.
        expect(none.kept).toBe(body.kept);
      } finally {
        (B as { fromPx: number }).fromPx = stood;
      }
      // The word liftsmall still gives the whole lift: more needled shoots than the move.
      const whole = drawnBy(rows, width, DESK_FOV, true);
      expect(whole.moving).toBe(body.moving);
      expect(whole.rode).toBe(body.rode);
      expect(whole.rest).toBeGreaterThan(whole.moving);
      expect(whole.lifted).toBe(true);
      expect(whole.kept).toBe(body.kept);
    }
  }, 480000);

  it('the body at rest alone stands at High only, between its two measures only, and under the bound only', () => {
    const B = F.restBody;
    // One row under and one over: 1440 by 900 (1,449) is the test above; 1,799 rows (2,896) is over the range.
    const over = drawnBy(F.needlesFar.rows - 1, 2560, DESK_FOV, false);
    expect(over.px).toBeGreaterThan(B.toPx);
    expect(over.rested).toBe(over.rode);
    expect(over.lifted).toBe(false);
    // Medium and Low inside the range: the rest is the move (1e874a4d as it stands).
    for (const level of ['medium', 'low'] as const) {
      const t = clock();
      const h = harness(true, config.levels[level].maxTriangles / config.levels.high.maxTriangles, 1440, 2560, false, false, false);
      h.camera.fov = DESK_FOV;
      h.camera.updateProjectionMatrix();
      h.frame('move', 554266);
      const rode = h.drawn();
      t.at(1000);
      h.frame('rest', 554266);
      t.at(9000);
      h.frame('rest', 554266);
      expect(h.drawn()).toBe(rode);
      expect(h.scene.userData.frameLifted).toBe(false);
      h.dispose();
    }
    // A page whose count leaves no room under the bound of 2,600,000 for the level's own count with its body: none.
    const t = clock();
    const h = harness(true, 1, 1440, 2560, false, false, false);
    h.camera.fov = DESK_FOV;
    h.camera.updateProjectionMatrix();
    h.frame('move', F.restLift.bound - F.restLift.spare);
    const rode = h.drawn();
    t.at(1000);
    h.frame('rest', F.restLift.bound - F.restLift.spare);
    t.at(9000);
    h.frame('rest', F.restLift.bound - F.restLift.spare);
    expect(h.drawn()).toBe(rode);
    expect(h.scene.userData.frameLifted).toBe(false);
    h.dispose();
  }, 480000);

  it('takes the lift from the setting\'s measure on: one number turns it on', () => {
    const stood = F.liftFromPx;
    try {
      (F as { liftFromPx: number }).liftFromPx = 1440;
      const from = drawnBy(900, 1440, DESK_FOV, false);
      expect(from.px).toBeGreaterThan(F.liftFromPx);
      expect(from.rest).toBeGreaterThan(from.moving);
      expect(from.lifted).toBe(true);
      expect(drawnBy(900, 1440, DESK_FOV, true)).toEqual(from);
    } finally {
      (F as { liftFromPx: number }).liftFromPx = stood;
    }
  }, 240000);
});
