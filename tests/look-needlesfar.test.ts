// Real needles where far cards stand on a large picture (decision (723), point 5): the look word `needlesfar`
// (lookSettings.fraser.needlesFar). A trial word, off, outside the word all. Held here: the word is the fir's and
// High's alone and stands by the picture's rows alone; under the gate, at Medium and Low and for a room's greens
// nothing is told and the fir is drawn as it rides; the older study words win where they are on; its body costs
// no triangle more than the study's; and by the count of tools/look-makes.mjs what the first view draws at 2160
// rows (the cap, half of High's bound) and at a desk's 1,800 rows (nothing moves).
//
// The cap by the page's count (decision (730), point 3 (a)): the whole page at High stays under High's bound at
// every lens, by a rule of the count and no table of lenses (needlesFarMost). Held here: the rule's numbers at the
// first and the nearest 4K view; that it falls at once and rises by two steps or back to its largest; that the
// drawer reads the frame before's count at the frame's own draw, first sample, and holds one cap a frame; that a
// lens moved far from its count, and a picture that is not the frame's own, are told nothing of it.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { sampleShare } from '../src/core/samplePattern';
import { buildFraserTwigs, needlesFarMost, thinStudyOf } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';
import { makeTwig } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const N = F.needlesFar;

afterEach(() => {
  sampleShare.value = 0;
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL, 'thinall', 'thinfront', 'needlesfar'] as const) setLook(word, false);
});

interface Makes { full: number; mid: number; thin: number; card: number }
interface View { rows: number; study: boolean; budget: number; page?: { counted: number; extra: number; most: number; triangles: number }; fir: { shoots: number; drawn: Makes; triangles: number } }
const count = (word: string, ...more: string[]): View => {
  const tool = new URL('../tools/look-makes.mjs', import.meta.url).pathname;
  const run = spawnSync(process.execPath, [tool, ...more, ...(more.includes('--view') ? [] : ['--view', 'first']), '--words', word, '--json'], { encoding: 'utf8' });
  expect(run.status, run.stderr).toBe(0);
  return (JSON.parse(run.stdout) as View[])[0]!;
};

describe('real needles where far cards stand, behind the word needlesfar', () => {
  it('is a trial word that is off and stands outside the word all (decision (723), point 5)', () => {
    expect(LOOK_TRIALS).toContain('needlesfar');
    expect(LOOK_KEPT).not.toContain('needlesfar');
    expect(LOOK_WITH_ALL).not.toContain('needlesfar');
    expect(lookOn('needlesfar')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('needlesfar')).toBe(false);
    lookFromAddress('?look=all,needlesfar');
    expect(lookOn('needlesfar')).toBe(true);
    expect(N).toEqual({ rows: 1900, most: 4300, body: { density: 800, widen: 1.9, long: 1.3, lie: 10, foot: true }, bound: 2600000, spare: 40000, step: 100, least: 1600, fresh: 0.05 });
    // The bound is High's own, of the page's settings.
    expect(N.bound).toBe(config.levels.high.maxTriangles);
  });

  it('says nothing with the word off, for a room\'s greens, under High and under its rows', () => {
    expect(thinStudyOf(true, 1, 2160)).toBeNull();
    setLook('needlesfar', true);
    expect(thinStudyOf(false, 1, 2160)).toBeNull();
    expect(thinStudyOf(true, 0.46, 2160)).toBeNull();
    expect(thinStudyOf(true, 0.173, 2160)).toBeNull();
    // A desk of 1440 by 900 at ratio 2 is a picture of 1,800 rows: the fir is drawn as it rides there.
    expect(thinStudyOf(true, 1, 1800)).toBeNull();
    expect(thinStudyOf(true, 1, N.rows - 1)).toBeNull();
  });

  it('stands by the picture\'s rows alone: the nearest shoots up to its cap, whatever their size', () => {
    setLook('needlesfar', true);
    for (const rows of [N.rows, 2160]) expect(thinStudyOf(true, 1, rows)).toEqual({ from: 0, most: 4300, crown: null });
  });

  it('gives way to the older study words where they are on', () => {
    setLook('needlesfar', true);
    setLook('thinall', true);
    expect(thinStudyOf(true, 1, 2160)).toEqual({ from: F.cardBelowPx, most: F.thinStudy.most, crown: null });
    setLook('thinfront', true);
    expect(thinStudyOf(true, 1, 2160)).toEqual({ from: 0, most: F.thinStudy.most, crown: F.thinStudy.crown });
    const text = readFileSync(new URL('../src/world/tree/fraser.ts', import.meta.url), 'utf8');
    expect(text).toContain("lookOn('thinfront') || lookOn('thinall') ? F.thinStudy.body : lookOn('needlesfar') ? F.needlesFar.body : undefined");
  });

  it('carries a body of its own that costs no triangle more than the study\'s, and leaves the twig before it as it rides', () => {
    for (const variant of [0, 1, 2]) {
      const plain = makeTwig(3, variant, 7);
      const study = makeTwig(3, variant, 7, F.thinStudy.body);
      const own = makeTwig(3, variant, 7, N.body);
      expect(own.bodyFrom).toBe(plain.index.length);
      expect(own.index.length).toBe(study.index.length);
      expect(own.index.length).toBeGreaterThan(plain.index.length);
      expect(Array.from(own.index.slice(0, plain.index.length))).toEqual(Array.from(plain.index));
    }
  });

  it('by the count: at 2160 rows the first view draws twice the cap as needles, half of High\'s bound; at a desk\'s 1,800 rows nothing moves', () => {
    const big = count('all,needlesfar');
    expect(big.rows).toBe(2160);
    expect(big.study).toBe(true);
    expect(big.fir.drawn).toEqual({ full: 0, mid: 0, thin: 2 * N.most, card: big.fir.shoots - 2 * N.most });
    expect(big.fir.triangles).toBeGreaterThan(0.49 * big.budget);
    expect(big.fir.triangles).toBeLessThan(0.51 * big.budget);
    const desk = count('all,needlesfar', '--window', '1440x900', '--ratio', '2');
    const rides = count('all', '--window', '1440x900', '--ratio', '2');
    expect(desk.rows).toBe(1800);
    expect(desk.study).toBe(false);
    expect(desk.fir.drawn).toEqual(rides.fir.drawn);
    expect(desk.fir.triangles).toBe(rides.fir.triangles);
  }, 120000);
});

// The page's count as it was read from drawn frames at 4K, High, under the word all (16 December): the first view
// 693,454 triangles, every shoot a far card; the nearest 2,117,758 with 570 thin shoots, each 53.5 more than a card.
const FIRST = 693454;
const NEAREST = 2117758 - 570 * 53.5;
const EXTRA = 140.5;

describe('the cap of the word needlesfar by the page\'s count (decision (730), point 3 (a))', () => {
  it('keeps the whole page under High\'s bound at the first and the nearest 4K view, by the count alone', () => {
    const first = needlesFarMost({ page: FIRST, extra: EXTRA, standing: null });
    expect(first).toBe(N.most);
    expect(FIRST + 2 * first * EXTRA).toBeLessThanOrEqual(N.bound);
    const nearest = needlesFarMost({ page: NEAREST, extra: EXTRA, standing: null });
    expect(nearest).toBe(1600);
    expect(NEAREST + 2 * nearest * EXTRA).toBe(2536863);
    expect(NEAREST + 2 * nearest * EXTRA).toBeLessThanOrEqual(N.bound - N.spare);
    // The cap as committed before the rule broke the bound there: 126 in 100.
    expect(NEAREST + 2 * N.most * EXTRA).toBeGreaterThan(N.bound);
  });

  it('holds for every page: whole steps, never over the bound less the spare, none where the page is full', () => {
    for (let page = 0; page <= 3000000; page += 12345) {
      const cap = needlesFarMost({ page, extra: EXTRA, standing: null });
      expect(cap % N.step).toBe(0);
      expect(cap).toBeGreaterThanOrEqual(0);
      expect(cap).toBeLessThanOrEqual(N.most);
      if (cap > 0) expect(page + 2 * cap * EXTRA).toBeLessThanOrEqual(N.bound - N.spare);
      // No step is left unused: one step more would pass the bound less the spare.
      if (cap < N.most) expect(page + 2 * (cap + N.step) * EXTRA).toBeGreaterThan(N.bound - N.spare);
    }
    expect(needlesFarMost({ page: N.bound, extra: EXTRA, standing: null })).toBe(0);
  });

  it('is the least where no count stands, and the least is under the bound at the nearest view', () => {
    expect(needlesFarMost({ page: null, extra: EXTRA, standing: null })).toBe(N.least);
    expect(needlesFarMost({ page: null, extra: EXTRA, standing: 4300 })).toBe(N.least);
    expect(NEAREST + 2 * N.least * EXTRA).toBeLessThanOrEqual(N.bound);
  });

  it('falls at once, and rises only by two steps or more, or back to its largest', () => {
    const at = (cap: number): number => N.bound - N.spare - 2 * cap * EXTRA - 1;
    // Falls at once, by one step.
    expect(needlesFarMost({ page: at(1700), extra: EXTRA, standing: 1800 })).toBe(1700);
    // One step up: the cap stays where it stood.
    expect(needlesFarMost({ page: at(1900), extra: EXTRA, standing: 1800 })).toBe(1800);
    // Two steps up: it rises.
    expect(needlesFarMost({ page: at(2000), extra: EXTRA, standing: 1800 })).toBe(2000);
    // Back to the largest, though one step up.
    expect(needlesFarMost({ page: at(N.most), extra: EXTRA, standing: N.most - N.step })).toBe(N.most);
    // With no cap standing the count alone speaks.
    expect(needlesFarMost({ page: at(1900), extra: EXTRA, standing: null })).toBe(1900);
  });

  it('thinStudyOf carries the cap of the count where a count is told, and the largest where none is kept', () => {
    setLook('needlesfar', true);
    expect(thinStudyOf(true, 1, 2160)).toEqual({ from: 0, most: N.most, crown: null });
    expect(thinStudyOf(true, 1, 2160, { page: NEAREST, extra: EXTRA, standing: null })).toEqual({ from: 0, most: 1600, crown: null });
    expect(thinStudyOf(true, 1, 2160, { page: null, extra: EXTRA, standing: null })).toEqual({ from: 0, most: N.least, crown: null });
    // Under the gate no count opens it; the older words take no count.
    expect(thinStudyOf(true, 1, 1800, { page: FIRST, extra: EXTRA, standing: null })).toBeNull();
    setLook('thinall', true);
    expect(thinStudyOf(true, 1, 2160, { page: NEAREST, extra: EXTRA, standing: null })).toEqual({ from: F.cardBelowPx, most: F.thinStudy.most, crown: null });
  });

  it('the drawer reads the frame before\'s count at the frame\'s own draw and holds one cap a frame', () => {
    for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL, 'needlesfar'] as const) setLook(word, true);
    const tree = growTree('fraser', 7.5, config.seed);
    const built = buildFraserTwigs(tree, config.seed);
    built.mesh.updateMatrixWorld(true);
    const info = { autoReset: false, render: { triangles: 0 } };
    let needled = 0;
    let cards = 0;
    const renderer = {
      info,
      getRenderTarget: () => null,
      setRenderTarget: () => undefined,
      getDrawingBufferSize: (v: THREE.Vector2) => v.set(3840, 2160),
      getContextAttributes: () => ({ antialias: false }),
      render: () => undefined,
      renderBufferDirect: (_c: unknown, _s: unknown, geometry: THREE.InstancedBufferGeometry, material: THREE.ShaderMaterial) => {
        if (material.defines?.CARD !== undefined) cards += geometry.instanceCount;
        else needled += geometry.instanceCount;
      },
    } as unknown as THREE.WebGLRenderer;
    const scene = new THREE.Scene();
    let before = 0;
    scene.onAfterRender = () => {
      before += 1;
    };
    const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60);
    const stand = (z: number): void => {
      camera.position.set(0, 1.2, z);
      camera.lookAt(0, 1.15, 0);
      camera.updateMatrixWorld(true);
    };
    stand(4.7);
    camera.userData.frameOwn = true;
    // One draw of the fir, then the frame's end with what the renderer counted (null: the scene's draw is not ended).
    const frame = (counted: number | null): number => {
      needled = 0;
      cards = 0;
      built.mesh.onBeforeRender(renderer, scene, camera, built.mesh.geometry, built.mesh.material as THREE.Material, null as never);
      if (counted !== null) {
        info.render.triangles = counted;
        (scene.onAfterRender as unknown as (r: THREE.WebGLRenderer, s: THREE.Scene, c: THREE.Camera) => void)(renderer, scene, camera);
      }
      return needled;
    };
    const all = (): number => needled + cards;
    try {
      // No count stands: the least. Every shoot in the picture is drawn, needled or a card.
      expect(frame(5000000)).toBe(2 * N.least);
      const shoots = all();
      expect(shoots).toBeGreaterThan(2 * N.most);
      // The scene's own teller is kept and called before the fir's.
      expect(before).toBe(1);
      // The page was full: no needled shoot, so the next count is the page itself.
      expect(frame(NEAREST)).toBe(0);
      expect(all()).toBe(shoots);
      // The nearest view's page: 1,600 of the tree's own and as many added. The renderer then counts the page with
      // those needles in it, and the drawer takes them off again: the cap stands, frame after frame.
      expect(frame(NEAREST + 2 * 1600 * EXTRA)).toBe(2 * 1600);
      expect(frame(5000000)).toBe(2 * 1600);
      expect(frame(FIRST)).toBe(0);
      // The first view's page: the largest cap, and it stands the same way.
      expect(frame(FIRST + 2 * N.most * EXTRA)).toBe(2 * N.most);
      expect(frame(null)).toBe(2 * N.most);
      // A frame of several samples is one cap. Its first sample is told the count that stands (the first view's)
      // and its own count, a full page, is taken; the samples after keep the first's cap though that count now
      // says none, and no count is taken from them, whatever the renderer says.
      expect(frame(5000000)).toBe(2 * N.most);
      sampleShare.value = 0.5;
      expect(frame(1)).toBe(2 * N.most);
      sampleShare.value = 0;
      // The next frame's first sample: the full page counted at the first sample before it.
      expect(frame(FIRST)).toBe(0);
      // A picture that is not the frame's own (a mirror's): the fir as it rides, as a fir made without the word
      // draws it at this lens, and no count is taken from it.
      camera.userData.frameOwn = false;
      const mirrored = frame(1);
      expect(all()).toBe(shoots);
      camera.userData.frameOwn = true;
      setLook('needlesfar', false);
      const plain = buildFraserTwigs(tree, config.seed);
      plain.mesh.updateMatrixWorld(true);
      needled = 0;
      plain.mesh.onBeforeRender(renderer, new THREE.Scene(), camera, plain.mesh.geometry, plain.mesh.material as THREE.Material, null as never);
      const rides = needled;
      plain.dispose();
      setLook('needlesfar', true);
      expect(mirrored).toBe(rides);
      expect(rides).toBeLessThan(2 * N.least);
      // The mirror's picture left the count as it was: the first view's page, the largest cap.
      expect(frame(5000000)).toBe(2 * N.most);
      // The lens moved by more than its share of its distance: the count is not this lens's, so the least.
      stand(4.7 * (1 - 2 * N.fresh));
      expect(frame(null)).toBe(2 * N.least);
      expect(before).toBe(11);
    } finally {
      built.dispose();
    }
  }, 120000);

  it('by the count of the tool: the first and the nearest 4K view with the page told stay under High\'s bound', () => {
    const first = count('all,needlesfar', '--page', String(FIRST));
    expect(first.page).toEqual({ counted: FIRST, extra: EXTRA, most: N.most, triangles: FIRST + 2 * N.most * EXTRA });
    expect(first.fir.drawn.thin).toBe(2 * N.most);
    const nearest = count('all,needlesfar', '--view', 'nearest', '--page', String(NEAREST));
    expect(nearest.page?.most).toBe(1600);
    expect(nearest.fir.drawn).toEqual({ full: 5, mid: 145, thin: 3200, card: 11276 });
    expect(nearest.page?.triangles).toBe(2536863);
    expect(nearest.page!.triangles).toBeLessThanOrEqual(nearest.budget);
    // Without the page told the tool keeps no count: the cap is the largest, as before.
    expect(count('all,needlesfar').page).toBeUndefined();
  }, 180000);
});
