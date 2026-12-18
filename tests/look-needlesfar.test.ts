// Real needles where far cards stand on a large picture (decision (723), point 5): the look word `needlesfar`
// (lookSettings.fraser.needlesFar). A trial word, off, outside the word all. Held here: the word is the fir's and
// High's alone and stands by the picture's rows alone; under the gate, at Medium and Low and for a room's greens
// nothing is told and the fir is drawn as it rides; the older study words win where they are on; its body costs
// no triangle more than the study's; and by the count of tools/look-makes.mjs what the first view draws at 2160
// rows (the cap, half of High's bound), that a desk's 1,800 rows open it (decision (730), point 3 (d)) and that
// under them (1,600 rows) nothing moves.
//
// The cap by the page's count (decision (730), point 3 (a)): the whole page at High stays under High's bound at
// every lens, by a rule of the count and no table of lenses (needlesFarMost). Held here: the rule's numbers at the
// first and the nearest 4K view; that it falls at once and rises by two steps or back to its largest; that the
// drawer reads the frame before's count at the frame's own draw, first sample, and holds one cap a frame; that a
// lens moved far from its count, and a picture that is not the frame's own, are told nothing of it.
//
// The body by the pixel (decision (730), point 3 (b)): a body's needle is widened only up to a breadth on the
// screen, keeps that breadth until its own is as much, and is its own from there; its length by the same share.
// Held here: the rule's numbers, that a needle never thins as the lens comes in, that each corner of a body's
// needle knows the way to its needle's foot, and that the drawing takes the rule for this word's body alone.
//
// The cap by hand, the rest and the pair (decision (747), points 2 to 4). Held here: a kept frame (the capture's
// mark on the scene) is told no count and leaves none, its cap is `kept`, and what it draws after any frame is
// what it draws on a fir made new; on the live page the word stands in a frame of more than one sample alone, a
// frame of one sample draws the fir as it rides; and the pair's word is this word with the near lamp's paint on
// the thin make, only where and when the needles stand.
//
// The stop eased (decision (758), point 4), the look word `needlesease`. Held here: the word is a trial, off,
// outside all; the share by the clock and a shoot's own number; that the rest's first frame draws the fir as it
// rides, that the needles come in shoot by shoot and never go back, never more than the rest whole, and stand
// whole after `ms`; that the pair's paint rises by the same share in a make of its own and the pair's own make is
// drawn from there; that without the word the pair is drawn as it was, to the number; and that a kept frame takes
// the needles whole at once, in the pair's own make, as without the word.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { sampleShare } from '../src/core/samplePattern';
import { pixelJitter } from '../src/core/sampler';
import { buildFraserTwigs, easeLevels, LEVEL_CARD, LEVEL_THIN, needlesSort, needlesEaseClock, needlesEaseOn, needlesEaseRank, needlesEaseShare, needlesFarBody, needlesFarMost, needlesFarOn, restMarkOf, thinStudyOf } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';
import { makeTwig } from '../src/world/tree/twig';

const F = lookSettings.fraser;
const N = F.needlesFar;

// The kept list as it stood before the pair and the eased stop joined it (decision (769), point 3). A fir is made
// here with this list and the words a test names, so that each test says which of the needles' words it stands on.
const BEFORE = LOOK_WITH_ALL.filter((word) => word !== 'needlespair' && word !== 'needlesease');
const pageClock = needlesEaseClock.now;
afterEach(() => {
  sampleShare.value = 0;
  needlesEaseClock.now = pageClock;
  needlesSort.every = false;
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL, 'thinall', 'thinfront', 'needlesfar', 'needlespair', 'needlesease', 'nearlamp', 'liftlow'] as const) setLook(word, false);
});

interface Makes { full: number; mid: number; thin: number; card: number }
interface View { rows: number; study: boolean; budget: number; page?: { counted: number; extra: number; most: number; triangles: number }; fir: { shoots: number; drawn: Makes; triangles: number } }
const count = (word: string, ...more: string[]): View => {
  const tool = new URL('../tools/look-makes.mjs', import.meta.url).pathname;
  const run = spawnSync(process.execPath, [tool, ...more, ...(more.includes('--view') ? [] : ['--view', 'first']), '--words', word, '--json'], { encoding: 'utf8' });
  expect(run.status, run.stderr).toBe(0);
  return (JSON.parse(run.stdout) as View[])[0]!;
};

/**
 * A fir with the words given, drawn by hand as the renderer draws it at 3840 by `rows`. `sample` is one sample of a
 * frame; `rest` a frame of two samples (the live page's still), told what the renderer counted at each (null: the
 * scene's draw is not ended) and answering the needled shoots of each; `frame` the same, answering its first
 * sample's; `move` a frame of one sample; `kept` a frame the capture marks, of one sample or two.
 */
const harness = (words: readonly string[], rows = 2160, without: readonly string[] = []) => {
  for (const word of ['fraser', 'room', 'lights', ...BEFORE, ...words] as const) setLook(word as never, true);
  for (const word of without) setLook(word as never, false);
  const tree = growTree('fraser', 7.5, config.seed);
  const built = buildFraserTwigs(tree, config.seed);
  built.mesh.updateMatrixWorld(true);
  const info = { autoReset: false, render: { triangles: 0 } };
  let needled = 0;
  let cards = 0;
  let drawn: string[] = [];
  // Each shoot drawn with its make: the make's own words, a colon, the shoot's number in the list.
  let listed: string[] = [];
  let lamped = 0;
  // The eased stop's own make of the paint: the shoots drawn in it and the share it was told.
  let easedShoots = 0;
  let easedShare: number | null = null;
  // The makes of the paint drawn with no shoot (the makes a rest alone draws, made at the opening: decision (769),
  // point 3a), since the fir was made. The renderer draws nothing and counts nothing for such a draw.
  const premade: string[] = [];
  const renderer = {
    info,
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(3840, rows),
    getContextAttributes: () => ({ antialias: false }),
    render: () => undefined,
    renderBufferDirect: (_c: unknown, _s: unknown, geometry: THREE.InstancedBufferGeometry, material: THREE.ShaderMaterial) => {
      if (geometry.instanceCount === 0) {
        premade.push(Object.keys(material.defines ?? {}).join('+'));
        return;
      }
      if (material.defines?.CARD !== undefined) cards += geometry.instanceCount;
      else needled += geometry.instanceCount;
      if (material.defines?.NEARLAMP !== undefined) lamped += geometry.instanceCount;
      if (material.defines?.NEAR_EASE !== undefined) {
        easedShoots += geometry.instanceCount;
        easedShare = (material.uniforms.uNearEase as { value: number }).value;
      }
      // What is drawn, to the number: the shoots of the list, each row's numbers, and how far the corners go.
      // (One number a shoot; what lies in the list past the count is an older frame's and is not drawn.)
      const list = (material.uniforms.tList!.value as THREE.DataTexture).image.data as Float32Array;
      let sum = 0;
      const make = `${geometry.drawRange.count}/${Object.keys(material.defines ?? {}).join('+')}`;
      for (let i = 0; i < geometry.instanceCount; i += 1) {
        sum = (sum * 31 + Math.round(list[i]! * 4096)) % 2147483647;
        listed.push(`${make}:${list[i]}`);
      }
      drawn.push(`${geometry.instanceCount}:${geometry.drawRange.count}:${sum}:${Object.keys(material.defines ?? {}).join('+')}`);
    },
  } as unknown as THREE.WebGLRenderer;
  const scene = new THREE.Scene();
  let before = 0;
  let ended = 0;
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
  let firstAll = 0;
  const sample = (share: number, counted: number | null): number => {
    sampleShare.value = share;
    needled = 0;
    cards = 0;
    lamped = 0;
    easedShoots = 0;
    easedShare = null;
    drawn = [];
    listed = [];
    built.mesh.onBeforeRender(renderer, scene, camera, built.mesh.geometry, built.mesh.material as THREE.Material, null as never);
    if (counted !== null) {
      info.render.triangles = counted;
      ended += 1;
      (scene.onAfterRender as unknown as (r: THREE.WebGLRenderer, s: THREE.Scene, c: THREE.Camera) => void)(renderer, scene, camera);
    }
    sampleShare.value = 0;
    if (share === 0) firstAll = needled + cards;
    return needled;
  };
  const rest = (counted: number | null, second: number | null = counted === null ? null : 1): [number, number] => [sample(0, counted), sample(0.5, second)];
  // How a fir made without a study word draws at this lens: the fir as it rides.
  let rode: number | null = null;
  const rides = (): number => {
    if (rode !== null) return rode;
    const on = words.filter((w) => lookOn(w as never));
    for (const w of on) setLook(w as never, false);
    const plain = buildFraserTwigs(tree, config.seed);
    plain.mesh.updateMatrixWorld(true);
    const keep = [needled, cards, lamped, drawn] as const;
    needled = 0;
    drawn = [];
    plain.mesh.onBeforeRender(renderer, new THREE.Scene(), camera, plain.mesh.geometry, plain.mesh.material as THREE.Material, null as never);
    rode = needled;
    plain.dispose();
    [needled, cards, lamped, drawn] = [keep[0], keep[1], keep[2], keep[3]];
    for (const w of on) setLook(w as never, true);
    return rode;
  };
  return {
    scene,
    camera,
    stand,
    sample,
    rest,
    frame: (counted: number | null): number => rest(counted)[0],
    move: (counted: number | null): number => sample(0, counted),
    kept: (samples: 1 | 2 = 1): number => {
      scene.userData.frameKept = true;
      const n = sample(0, 1);
      if (samples === 2) expect(sample(0.5, 1)).toBe(n);
      return n;
    },
    all: (): number => firstAll,
    drawn: (): string => drawn.join(' '),
    listed: (): string[] => listed,
    lamped: (): number => lamped,
    eased: (): { shoots: number; share: number | null } => ({ shoots: easedShoots, share: easedShare }),
    rides,
    before: (): number => before,
    ended: (): number => ended,
    premade: (): string[] => premade.slice(),
    /** The level's ask from now on (src/scenes/levels.ts), as the scene sets it when the level changes. */
    detail: (next: number): void => built.setDetail(next),
    dispose: (): void => built.dispose(),
  };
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
    expect(N).toEqual({ rows: 1800, most: 4300, body: { density: 800, widen: 1.9, long: 1.3, lie: 10, foot: true }, byDots: { from: 2 }, bound: 2600000, spare: 40000, step: 100, least: 1600, kept: 1600, fresh: 0.05 });
    // The bound is High's own, of the page's settings.
    expect(N.bound).toBe(config.levels.high.maxTriangles);
  });

  it('says nothing with the word off, for a room\'s greens, under High and under its rows', () => {
    expect(thinStudyOf(true, 1, 2160)).toBeNull();
    setLook('needlesfar', true);
    expect(thinStudyOf(false, 1, 2160)).toBeNull();
    expect(thinStudyOf(true, 0.46, 2160)).toBeNull();
    expect(thinStudyOf(true, 0.173, 2160)).toBeNull();
    // A desk of 1440 by 900 at ratio 2 is a picture of 1,800 rows: the gate (decision (730), point 3 (d)).
    expect(N.rows).toBe(1800);
    expect(thinStudyOf(true, 1, 1799)).toBeNull();
    expect(thinStudyOf(true, 1, 1440)).toBeNull();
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
    expect(text).toContain("lookOn('thinfront') || lookOn('thinall') ? F.thinStudy.body : needlesFarOn() ? F.needlesFar.body : undefined");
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

  it('by the count: at 2160 rows the first view draws twice the cap as needles, half of High\'s bound; a desk\'s 1,800 rows open it; at 1,600 rows nothing moves', () => {
    const big = count('all,needlesfar');
    expect(big.rows).toBe(2160);
    expect(big.study).toBe(true);
    expect(big.fir.drawn).toEqual({ full: 0, mid: 0, thin: 2 * N.most, card: big.fir.shoots - 2 * N.most });
    expect(big.fir.triangles).toBeGreaterThan(0.49 * big.budget);
    expect(big.fir.triangles).toBeLessThan(0.51 * big.budget);
    const desk = count('all,needlesfar', '--window', '1440x900', '--ratio', '2');
    expect(desk.rows).toBe(1800);
    expect(desk.study).toBe(true);
    expect(desk.fir.drawn).toEqual({ full: 0, mid: 0, thin: 2 * N.most, card: desk.fir.shoots - 2 * N.most });
    const under = count('all,needlesfar', '--window', '1440x800', '--ratio', '2');
    const rides = count('all', '--window', '1440x800', '--ratio', '2');
    expect(under.rows).toBe(1600);
    expect(under.study).toBe(false);
    expect(under.fir.drawn).toEqual(rides.fir.drawn);
    expect(under.fir.triangles).toBe(rides.fir.triangles);
  }, 180000);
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
    expect(thinStudyOf(true, 1, N.rows - 1, { page: FIRST, extra: EXTRA, standing: null })).toBeNull();
    setLook('thinall', true);
    expect(thinStudyOf(true, 1, 2160, { page: NEAREST, extra: EXTRA, standing: null })).toEqual({ from: F.cardBelowPx, most: F.thinStudy.most, crown: null });
  });

  it('thinStudyOf: a kept frame\'s cap is by hand whatever count is told, a moving frame has no needles, and the pair\'s word says the same', () => {
    for (const word of ['needlesfar', 'needlespair'] as const) {
      setLook(word, true);
      expect(needlesFarOn()).toBe(true);
      expect(thinStudyOf(true, 1, 2160, undefined, 'kept')).toEqual({ from: 0, most: N.kept, crown: null });
      expect(thinStudyOf(true, 1, 2160, { page: FIRST, extra: EXTRA, standing: N.most }, 'kept')).toEqual({ from: 0, most: N.kept, crown: null });
      expect(thinStudyOf(true, 1, 2160, { page: FIRST, extra: EXTRA, standing: null }, 'rest')).toEqual({ from: 0, most: N.most, crown: null });
      expect(thinStudyOf(true, 1, 2160, { page: FIRST, extra: EXTRA, standing: null }, 'move')).toBeNull();
      expect(thinStudyOf(true, 1, N.rows - 1, undefined, 'kept')).toBeNull();
      expect(thinStudyOf(true, 0.5, 2160, undefined, 'kept')).toBeNull();
      setLook(word, false);
      expect(needlesFarOn()).toBe(false);
    }
    // The cap by hand is the nearest view's: under High's bound at every lens by the rule of the count.
    expect(N.kept).toBe(needlesFarMost({ page: NEAREST, extra: EXTRA, standing: null }));
    expect(N.kept).toBeLessThanOrEqual(N.least);
  });

  it('the drawer reads the frame before\'s count at the frame\'s own draw and holds one cap a frame', () => {
    const h = harness(['needlesfar']);
    const { frame, all } = h;
    try {
      // A resting frame before any: its first sample is a moving frame's, its second finds no count: the least.
      expect(h.rest(null)).toEqual([h.rides(), 2 * N.least]);
      // No count stands: the least. Every shoot in the picture is drawn, needled or a card.
      expect(frame(5000000)).toBe(2 * N.least);
      const shoots = all();
      expect(shoots).toBeGreaterThan(2 * N.most);
      // The scene's own teller is kept and called before the fir's.
      expect(h.before()).toBe(h.ended());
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
      expect(h.rest(5000000, 1)).toEqual([2 * N.most, 2 * N.most]);
      // The next frame's first sample: the full page counted at the first sample before it.
      expect(frame(FIRST)).toBe(0);
      // A picture that is not the frame's own (a mirror's): the fir as it rides, as a fir made without the word
      // draws it at this lens, and no count is taken from it.
      h.camera.userData.frameOwn = false;
      const mirrored = frame(1);
      expect(all()).toBe(shoots);
      h.camera.userData.frameOwn = true;
      expect(mirrored).toBe(h.rides());
      expect(h.rides()).toBeLessThan(2 * N.least);
      // The mirror's picture left the count as it was: the first view's page, the largest cap.
      expect(frame(5000000)).toBe(2 * N.most);
      // The lens moved by more than its share of its distance: the count is not this lens's, so the least.
      h.stand(4.7 * (1 - 2 * N.fresh));
      expect(frame(null)).toBe(2 * N.least);
      expect(h.before()).toBe(h.ended());
    } finally {
      h.dispose();
    }
  }, 120000);

  it('by the count of the tool: the first and the nearest 4K view with the page told stay under High\'s bound', () => {
    const first = count('all,needlesfar', '--page', String(FIRST));
    expect(first.page).toEqual({ counted: FIRST, extra: EXTRA, most: N.most, triangles: FIRST + 2 * N.most * EXTRA });
    expect(first.fir.drawn.thin).toBe(2 * N.most);
    const nearest = count('all,needlesfar', '--view', 'nearest', '--page', String(NEAREST));
    expect(nearest.page?.most).toBe(1600);
    // The pin was full 5, mid 145, thin 3200, card 11276. The word restneedle is under the word all (decision (909),
    // point 4): a frame at rest gives the lighter make to 1,545 shoots, 1,400 of them far cards before. Without the
    // word the old count stands, to the number.
    expect(nearest.fir.drawn).toEqual({ full: 5, mid: 1545, thin: 3200, card: 9876 });
    const before = count('all,needlesfar,-restneedle', '--view', 'nearest', '--page', String(NEAREST));
    expect(before.fir.drawn).toEqual({ full: 5, mid: 145, thin: 3200, card: 11276 });
    expect(before.page?.triangles).toBe(2536863);
    // The tool's page is the page with the word's needles and no lighter shoot more: under High's bound, as it was.
    expect(nearest.page?.triangles).toBe(2536863);
    expect(nearest.page!.triangles).toBeLessThanOrEqual(nearest.budget);
    // What the lighter shoots add at rest, by the fir's own triangles (1,138,804 against 577,534): the page at rest
    // is over the bound of a move and under the bound of a frame at rest (decision (888), point 3).
    const more = nearest.fir.triangles! - before.fir.triangles!;
    expect(more).toBe(1138804 - 577534);
    expect(nearest.page!.triangles + more).toBeGreaterThan(nearest.budget);
    expect(nearest.page!.triangles + more).toBeLessThanOrEqual(lookSettings.fraser.restNeedle.bound);
    // Without the page told the tool keeps no count: the cap is the largest, as before.
    expect(count('all,needlesfar').page).toBeUndefined();
  }, 180000);
});

describe('the body by the pixel of the word needlesfar (decision (730), point 3 (b))', () => {
  it('is the whole body up to 2 dots of a needle\'s own breadth, the needle\'s own from 3.8, and one breadth on the screen between', () => {
    for (const dots of [0.5, 1.39, 1.83, 2]) expect(needlesFarBody(dots)).toEqual({ widen: N.body.widen, long: N.body.long });
    for (const dots of [3.8, 4.68, 10, 24]) {
      expect(needlesFarBody(dots).widen).toBe(1);
      expect(needlesFarBody(dots).long).toBeCloseTo(1, 12);
    }
    const mid = needlesFarBody(2.9);
    expect(mid.widen).toBeCloseTo(3.8 / 2.9, 12);
    expect(mid.long).toBeCloseTo(1.3 - 0.3 * ((1.9 - 3.8 / 2.9) / 0.9), 12);
    // A needle never thins and never shortens on the screen as the lens comes in.
    let broad = 0;
    let long = 0;
    for (let dots = 0.25; dots <= 30; dots += 0.01) {
      const body = needlesFarBody(dots);
      expect(body.widen * dots).toBeGreaterThanOrEqual(broad - 1e-9);
      expect(body.long * dots).toBeGreaterThanOrEqual(long - 1e-9);
      if (dots >= 2 && dots <= 3.8) expect(body.widen * dots).toBeCloseTo(3.8, 9);
      broad = body.widen * dots;
      long = body.long * dots;
    }
  });

  it('each corner of a body\'s needle knows the way to its needle\'s foot; the twig before the body knows none', () => {
    for (const variant of [0, 1, 2]) {
      const plain = makeTwig(3, variant, 7);
      const own = makeTwig(3, variant, 7, N.body);
      expect(plain.bodyFoot).toBeUndefined();
      const foot = own.bodyFoot!;
      expect(foot.length).toBe(own.position.length);
      const before = new Set(Array.from(own.index.slice(0, own.bodyFrom!)));
      for (const corner of before) expect([foot[corner * 3], foot[corner * 3 + 1], foot[corner * 3 + 2]]).toEqual([0, 0, 0]);
      const at = (corner: number): number[] => [0, 1, 2].map((k) => own.position[corner * 3 + k]! + foot[corner * 3 + k]!);
      for (let k = own.bodyFrom!; k < own.index.length; k += 3) {
        const [a, b, c] = [own.index[k]!, own.index[k + 1]!, own.index[k + 2]!];
        expect(before.has(a) || before.has(b) || before.has(c)).toBe(false);
        // The two corners of the foot and the end all point at one place: the middle of the foot.
        for (const j of [0, 1, 2]) {
          expect(at(b)[j]).toBeCloseTo(at(a)[j]!, 6);
          expect(at(c)[j]).toBeCloseTo(at(a)[j]!, 6);
        }
        // The foot's corners stand half the needle's breadth from it, the end the needle's length.
        const far = (corner: number): number => Math.hypot(foot[corner * 3]!, foot[corner * 3 + 1]!, foot[corner * 3 + 2]!);
        expect(far(a)).toBeCloseTo(own.needle[a * 4 + 2]!, 6);
        expect(far(b)).toBeCloseTo(own.needle[b * 4 + 2]!, 6);
        expect(own.needle[a * 4 + 1]).toBe(0);
        expect(own.needle[c * 4 + 1]).toBe(1);
        expect(far(c)).toBeGreaterThan(4 * far(a));
      }
    }
  });

  it('the drawing takes the rule on the thin make with this word\'s body alone, and reckons as the page does', () => {
    interface Drawn { define: boolean; told: THREE.Vector4 | undefined; corners: boolean }
    const drawnOf = (words: readonly string[]): Drawn[] => {
      for (const word of ['fraser', 'room', 'lights', ...BEFORE, ...words] as const) setLook(word as never, true);
      const built = buildFraserTwigs(growTree('fraser', 7.5, config.seed), config.seed);
      built.mesh.updateMatrixWorld(true);
      const out: Drawn[] = [];
      const renderer = {
        info: { autoReset: true },
        getRenderTarget: () => null,
        setRenderTarget: () => undefined,
        getDrawingBufferSize: (v: THREE.Vector2) => v.set(3840, 2160),
        getContextAttributes: () => ({ antialias: false }),
        render: () => undefined,
        renderBufferDirect: (_c: unknown, _s: unknown, geometry: THREE.InstancedBufferGeometry, material: THREE.ShaderMaterial) => {
          out.push({ define: material.defines?.BODY_BY_DOTS !== undefined, told: material.uniforms.uBodyDots?.value as THREE.Vector4 | undefined, corners: geometry.getAttribute('aBody') !== undefined });
        },
      } as unknown as THREE.WebGLRenderer;
      const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60);
      camera.position.set(0, 1.2, 4.7);
      camera.lookAt(0, 1.15, 0);
      camera.updateMatrixWorld(true);
      camera.userData.frameOwn = true;
      built.mesh.onBeforeRender(renderer, new THREE.Scene(), camera, built.mesh.geometry, built.mesh.material as THREE.Material, null as never);
      const px = (2160 * camera.projectionMatrix.elements[5]!) / 2;
      for (const d of out) if (d.told) expect(d.told.toArray()).toEqual([F.needleWidth * px, N.byDots.from, N.body.widen, N.body.long]);
      built.dispose();
      for (const word of words) setLook(word as never, false);
      return out;
    };
    const word = drawnOf(['needlesfar']);
    const thin = word.filter((d) => d.define);
    expect(thin.length).toBeGreaterThan(0);
    expect(thin.length).toBeLessThan(word.length);
    for (const d of word) expect([d.define, d.told !== undefined, d.corners]).toEqual([d.define, d.define, d.define]);
    // The older study's body, and the fir as it rides, are drawn as they were.
    for (const d of [...drawnOf(['needlesfar', 'thinfront']), ...drawnOf([])]) expect([d.define, d.told, d.corners]).toEqual([false, undefined, false]);
    const text = readFileSync(new URL('../src/world/tree/fraser.ts', import.meta.url), 'utf8');
    expect(text).toContain('float bodyDots = uBodyDots.x / max(distance(cameraPosition, (modelMatrix * vec4(a.xyz, 1.0)).xyz), 1e-3);');
    expect(text).toContain('float bodyWiden = clamp(uBodyDots.z * uBodyDots.y / max(bodyDots, 1e-3), 1.0, uBodyDots.z);');
    expect(text).toContain('float bodyLong = mix(uBodyDots.w, 1.0, (uBodyDots.z - bodyWiden) / max(uBodyDots.z - 1.0, 1e-4)) / uBodyDots.w;');
    // Restated by decision (1190), point B 3: the same line times the body's growth (uBodyIn), which is 1 wherever
    // no lift is coming in (tests/look-restlift.test.ts holds that); the rule by the dots is as it stood.
    expect(text).toContain('placed += aBody * (1.0 - mix(bodyWide, bodyLong, aNeedle.y) * uBodyIn);');
    // Every line of the rule in the drawing stands behind its own switch.
    expect(text.match(/#ifdef BODY_BY_DOTS/g)).toHaveLength(3);
    expect(text.match(/aBody|uBodyDots|bodyWide\b|bodyLong|bodyWiden/g)!.length).toBeGreaterThan(8);
  }, 180000);
});

describe('the cap by hand, the rest and the pair of the word needlesfar (decision (747), points 2 to 4)', () => {
  it('the pair\'s word is a trial word that is off by itself and the thirty-first under the word all (decision (769), point 3)', () => {
    expect(LOOK_TRIALS).toContain('needlespair');
    expect(LOOK_KEPT).not.toContain('needlespair');
    expect(lookOn('needlespair')).toBe(false);
    expect(LOOK_WITH_ALL.indexOf('needlespair')).toBe(30);
    // The words it is made of stay outside the word all: the pair alone is kept.
    expect(LOOK_WITH_ALL).not.toContain('needlesfar');
    expect(LOOK_WITH_ALL).not.toContain('nearlamp');
    lookFromAddress('?look=all');
    expect([lookOn('needlespair'), lookOn('needlesfar'), lookOn('nearlamp')]).toEqual([true, false, false]);
    setLook('needlespair', false);
    lookFromAddress('?look=all,-needlespair');
    expect(lookOn('needlespair')).toBe(false);
  });

  it('a kept frame after any frame draws what it draws on a fir made new, and neither reads the count nor leaves one', () => {
    const cold = harness(['needlesfar']);
    let fresh = '';
    try {
      // A cold page: the first frame the fir ever draws is a kept one.
      expect(cold.kept()).toBe(2 * N.kept);
      fresh = cold.drawn();
      expect(cold.scene.userData.frameKept).toBe(false);
    } finally {
      cold.dispose();
    }
    const h = harness(['needlesfar']);
    try {
      // After resting frames whose cap stands at the largest by the count.
      h.rest(null);
      h.frame(FIRST);
      expect(h.frame(FIRST + 2 * N.most * EXTRA)).toBe(2 * N.most);
      expect(h.drawn()).not.toBe(fresh);
      expect(h.kept()).toBe(2 * N.kept);
      expect(h.drawn()).toBe(fresh);
      // A kept frame after a kept frame, and one of two samples: the same again, sample by sample.
      expect(h.kept(2)).toBe(2 * N.kept);
      expect(h.drawn()).toBe(fresh);
      // The count is as the resting frames left it, though the kept frames' draws were ended with a count of 1.
      expect(h.frame(FIRST + 2 * N.most * EXTRA)).toBe(2 * N.most);
      // After moving frames, and after a full page was counted.
      h.move(5000000);
      expect(h.move(5000000)).toBe(h.rides());
      expect(h.kept()).toBe(2 * N.kept);
      expect(h.drawn()).toBe(fresh);
      // The mark is the frame's alone: the frame after it is the live page's again.
      expect(h.move(FIRST)).toBe(h.rides());
    } finally {
      h.dispose();
    }
  }, 120000);

  it('on the live page the word stands at rest only: a frame of one sample draws the fir as it rides', () => {
    const h = harness(['needlesfar']);
    try {
      // Frames of one sample, whatever is counted: the fir as it rides, every shoot drawn.
      expect(h.move(FIRST)).toBe(h.rides());
      const moving = h.drawn();
      expect(h.move(FIRST)).toBe(h.rides());
      expect(h.drawn()).toBe(moving);
      // The rest's first frame: its first sample is a moving frame's still, its second takes the needles by the
      // count that first sample left (the first view's page: the largest cap).
      expect(h.rest(FIRST)).toEqual([h.rides(), 2 * N.most]);
      // The frames of the rest: needles in every sample, the cap standing.
      expect(h.rest(FIRST + 2 * N.most * EXTRA)).toEqual([2 * N.most, 2 * N.most]);
      // The first frame of a move is told by the frame before it: it carries the needles still. The next is the
      // fir as it rides, to the number, and the cap that stood is ended.
      expect(h.move(FIRST + 2 * N.most * EXTRA)).toBe(2 * N.most);
      expect(h.move(NEAREST)).toBe(h.rides());
      expect(h.drawn()).toBe(moving);
      // A rest at another lens's page (the nearest view's) after the move: no needle more than that page's cap,
      // though the largest stood before the move.
      // (The moving sample draws today's thin shoots, so its count is the nearest view's whole count of today.)
      expect(h.rest(2117758)).toEqual([h.rides(), 2 * 1600]);
    } finally {
      h.dispose();
    }
  }, 120000);

  it('the pair: the near lamp\'s paint on the thin make where and when the needles stand, and nowhere else', () => {
    const h = harness(['needlespair']);
    try {
      // A moving frame: the fir as it rides, no shoot in the near lamp's paint.
      expect(h.move(FIRST)).toBe(h.rides());
      expect(h.lamped()).toBe(0);
      // A kept frame: the cap by hand, and every needled thin shoot in the near lamp's paint.
      expect(h.kept()).toBe(2 * N.kept);
      expect(h.lamped()).toBeGreaterThanOrEqual(2 * N.kept);
      expect(h.lamped()).toBeLessThanOrEqual(h.kept());
      // A picture that is not the frame's own: the fir as it rides, none in that paint.
      h.camera.userData.frameOwn = false;
      expect(h.move(1)).toBe(h.rides());
      expect(h.lamped()).toBe(0);
    } finally {
      h.dispose();
    }
    // Under the gate the pair's word draws no shoot in that paint, kept frame or not.
    const low = harness(['needlespair'], N.rows - 1);
    try {
      expect(low.kept()).toBe(low.rides());
      expect(low.lamped()).toBe(0);
    } finally {
      low.dispose();
    }
  }, 120000);

  it('the capture marks a kept frame in one line, and the fir takes the mark off as it reads it', () => {
    const api = readFileSync(new URL('../src/capture/api.ts', import.meta.url), 'utf8');
    expect(api.split('frameKept').length - 1).toBe(1);
    expect(api).toMatch(/scene\.setWhole\?\.\(true\);\n\s+scene\.scene\.userData\.frameKept = true;/);
    const fir = readFileSync(new URL('../src/world/tree/fraser.ts', import.meta.url), 'utf8');
    // The old pin: kept by the capture's mark, else by the samples of the frame before. The new one (decision (849),
    // point 9): kept by the capture's mark, else what the loop's mark says, else by the samples; both marks taken off.
    expect(fir).toContain("farFrame = scene.userData.frameKept === true ? 'kept' : mark !== null ? mark : farMany ? 'rest' : 'move';\n        scene.userData.frameKept = false;\n        scene.userData.frameRest = undefined;");
  });
});

describe('the stop eased, behind the word needlesease', () => {
  const E = F.needlesEase;
  const WHOLE = FIRST + 2 * N.most * EXTRA;

  it('is a trial word that is off by itself and the thirty-second under the word all, and stands only with the needles\' word (decisions (758), point 4, and (769), point 3)', () => {
    expect(LOOK_TRIALS).toContain('needlesease');
    expect(LOOK_KEPT).not.toContain('needlesease');
    expect(LOOK_WITH_ALL.indexOf('needlesease')).toBe(31);
    expect(lookOn('needlesease')).toBe(false);
    lookFromAddress('?look=all');
    expect([lookOn('needlesease'), needlesEaseOn(), lookOn('needlespair')]).toEqual([true, true, true]);
    for (const word of ['needlespair', 'needlesease'] as const) setLook(word, false);
    // The stop's word without the needles' word acts on nothing.
    lookFromAddress('?look=all,-needlespair');
    expect([lookOn('needlesease'), needlesEaseOn()]).toEqual([true, false]);
    for (const word of ['needlespair', 'needlesease'] as const) setLook(word, false);
    lookFromAddress('?look=all,-needlesease');
    expect([lookOn('needlesease'), needlesEaseOn(), lookOn('needlespair')]).toEqual([false, false, true]);
    for (const word of ['needlespair', 'needlesease'] as const) setLook(word, false);
    lookFromAddress('?look=all,needlesfar,needlesease');
    expect(needlesEaseOn()).toBe(true);
    lookFromAddress('');
    expect(E).toEqual({ ms: 250 });
  });

  it('the share goes by the clock from 0 to 1 over `ms`; a shoot\'s own number is fixed and scattered; only a far card waits', () => {
    expect(needlesEaseShare(0)).toBe(0);
    expect(needlesEaseShare(-5)).toBe(0);
    expect(needlesEaseShare(E.ms / 2)).toBe(0.5);
    expect(needlesEaseShare(E.ms)).toBe(1);
    expect(needlesEaseShare(E.ms * 40)).toBe(1);
    expect(needlesEaseShare(10, 0)).toBe(1);
    let sum = 0;
    const tenths = new Array<number>(10).fill(0);
    for (let i = 0; i < 20000; i += 1) {
      const r = needlesEaseRank(i);
      expect(r).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThan(1);
      expect(needlesEaseRank(i)).toBe(r);
      sum += r;
      tenths[Math.floor(r * 10)]! += 1;
    }
    expect(sum / 20000).toBeGreaterThan(0.49);
    expect(sum / 20000).toBeLessThan(0.51);
    for (const n of tenths) expect(Math.abs(n - 2000)).toBeLessThan(200);
    // Neighbours in the list do not come in together: of the first thousand, about half are under a half.
    let under = 0;
    for (let i = 0; i < 1000; i += 1) if (needlesEaseRank(i) < 0.5) under += 1;
    expect(Math.abs(under - 500)).toBeLessThan(60);
    // The lists, in the fir's own numbers: 0 full, 1 lighter, 2 a far card, 3 thin, 4 none.
    expect([LEVEL_CARD, LEVEL_THIN]).toEqual([2, 3]);
    const whole = Uint8Array.from([3, 3, 3, 3, 0, 1, 2, 3, 4, 3]);
    const rides = Uint8Array.from([2, 2, 3, 2, 0, 1, 2, 2, 4, 3]);
    const none = whole.slice();
    expect(easeLevels(none, rides, 10, 1)).toBe(0);
    expect(Array.from(none)).toEqual(Array.from(whole));
    const all = whole.slice();
    expect(easeLevels(all, rides, 10, 0)).toBe(4);
    expect(Array.from(all)).toEqual(Array.from(rides));
    const half = whole.slice();
    const waits = [0, 1, 3, 7].filter((i) => needlesEaseRank(i) >= 0.5);
    expect(easeLevels(half, rides, 10, 0.5)).toBe(waits.length);
    for (const i of [0, 1, 3, 7]) expect(half[i]).toBe(waits.includes(i) ? LEVEL_CARD : LEVEL_THIN);
    // Past the count nothing is read.
    const short = whole.slice();
    expect(easeLevels(short, rides, 2, 0)).toBe(2);
    expect(Array.from(short.subarray(2))).toEqual(Array.from(whole.subarray(2)));
  });

  it('the needles come in shoot by shoot over `ms`, never go back, are never more than the rest whole, and the pair\'s paint rises by the same share', () => {
    // The pair without the word: what a move, the rest's frames and a kept frame draw, to the number.
    const plain = harness(['needlespair']);
    let moving = '';
    let whole = '';
    let kept = '';
    let rides = 0;
    try {
      rides = plain.rides();
      plain.move(FIRST);
      moving = plain.drawn();
      expect(plain.rest(FIRST)).toEqual([rides, 2 * N.most]);
      expect(plain.rest(WHOLE)).toEqual([2 * N.most, 2 * N.most]);
      whole = plain.drawn();
      expect(plain.eased()).toEqual({ shoots: 0, share: null });
      expect(whole).not.toContain('NEAR_EASE');
      plain.move(WHOLE);
      plain.move(FIRST);
      expect(plain.kept()).toBe(2 * N.kept);
      kept = plain.drawn();
    } finally {
      plain.dispose();
    }
    let clock = 1000;
    needlesEaseClock.now = () => clock;
    const h = harness(['needlespair', 'needlesease']);
    try {
      // A moving frame: the fir as it rides, to the number, as without the word.
      expect(h.move(FIRST)).toBe(rides);
      expect(h.drawn()).toBe(moving);
      // The rest's first frame: both samples the fir as it rides; the ease begins at its second, no shoot come in.
      expect(h.rest(FIRST)).toEqual([rides, rides]);
      expect(h.eased().share).toBe(0);
      // The frames after it, by the clock: more shoots each, never fewer, never more than the rest whole.
      let before = rides;
      for (const ms of [25, 50, 100, 125, 200, 240]) {
        clock = 1000 + ms;
        const [a, b] = h.rest(FIRST + (before - rides) * EXTRA);
        // A frame of several samples is one share.
        expect(b).toBe(a);
        expect(a).toBeGreaterThan(before);
        expect(a).toBeLessThan(2 * N.most);
        // About the share of the shoots that waited, by their own numbers.
        expect(Math.abs((a - rides) / (2 * N.most - rides) - ms / E.ms)).toBeLessThan(0.04);
        // The pair's paint by the same share, in the ease's own make, on every needled thin shoot.
        expect(h.eased().share).toBe(ms / E.ms);
        expect(h.eased().shoots).toBe(h.lamped());
        expect(h.eased().shoots).toBeGreaterThan(0);
        before = a;
      }
      // After `ms`: whole, in the pair's own make, to the number as without the word.
      clock = 1000 + E.ms;
      expect(h.rest(WHOLE)).toEqual([2 * N.most, 2 * N.most]);
      expect(h.drawn()).toBe(whole);
      expect(h.eased()).toEqual({ shoots: 0, share: null });
      clock = 1000 + 90000;
      expect(h.rest(WHOLE)).toEqual([2 * N.most, 2 * N.most]);
      expect(h.drawn()).toBe(whole);
      // A move ends it: the first moving frame carries the needles still (it reads the frame before), the next is
      // the fir as it rides, and the rest after it begins again with no shoot come in.
      expect(h.move(WHOLE)).toBe(2 * N.most);
      expect(h.move(FIRST)).toBe(rides);
      expect(h.drawn()).toBe(moving);
      clock += 5;
      expect(h.rest(FIRST)).toEqual([rides, rides]);
      clock += E.ms / 2;
      const [mid] = h.rest(FIRST);
      expect(mid).toBeGreaterThan(rides);
      expect(mid).toBeLessThan(2 * N.most);
      // A kept frame in the middle of the ease: whole at once by its own cap, in the pair's own make, to the number
      // as without the word; and it is told no share.
      expect(h.kept()).toBe(2 * N.kept);
      expect(h.drawn()).toBe(kept);
      expect(h.eased()).toEqual({ shoots: 0, share: null });
      expect(h.kept(2)).toBe(2 * N.kept);
      expect(h.drawn()).toBe(kept);
    } finally {
      h.dispose();
    }
    // A kept frame on a fir made new with the word: the same, to the number.
    const cold = harness(['needlespair', 'needlesease']);
    try {
      cold.move(FIRST);
      expect(cold.kept()).toBe(2 * N.kept);
      expect(cold.drawn()).toBe(kept);
      expect(cold.eased()).toEqual({ shoots: 0, share: null });
    } finally {
      cold.dispose();
    }
  }, 240000);

  it('with the needles\' word alone the shoots come in the same way and no paint is made for it; under the gate nothing is eased', () => {
    let clock = 0;
    needlesEaseClock.now = () => clock;
    const h = harness(['needlesfar', 'needlesease']);
    try {
      const rides = h.rides();
      expect(h.move(FIRST)).toBe(rides);
      expect(h.rest(FIRST)).toEqual([rides, rides]);
      clock = E.ms / 2;
      const [a] = h.rest(FIRST);
      expect(a).toBeGreaterThan(rides);
      expect(a).toBeLessThan(2 * N.most);
      expect(h.eased()).toEqual({ shoots: 0, share: null });
      clock = E.ms;
      expect(h.rest(WHOLE)).toEqual([2 * N.most, 2 * N.most]);
    } finally {
      h.dispose();
    }
    const low = harness(['needlespair', 'needlesease'], N.rows - 1);
    try {
      expect(low.move(FIRST)).toBe(low.rides());
      const moving = low.drawn();
      expect(low.rest(FIRST)).toEqual([low.rides(), low.rides()]);
      expect(low.drawn()).toBe(moving);
      expect(low.eased()).toEqual({ shoots: 0, share: null });
    } finally {
      low.dispose();
    }
  }, 240000);

  it('the word alone, without the needles\' word, makes and draws nothing of its own', () => {
    const plain = harness([]);
    let moving = '';
    let resting = '';
    try {
      plain.move(FIRST);
      moving = plain.drawn();
      plain.rest(FIRST);
      resting = plain.drawn();
    } finally {
      plain.dispose();
    }
    const h = harness(['needlesease']);
    try {
      h.move(FIRST);
      expect(h.drawn()).toBe(moving);
      h.rest(FIRST);
      expect(h.drawn()).toBe(resting);
      expect(h.eased()).toEqual({ shoots: 0, share: null });
    } finally {
      h.dispose();
    }
  }, 240000);
});

describe('the sort once a resting frame (decision (769), point 2)', () => {
  const SAMPLES = 4;
  /** A resting frame of four samples, each a window moved by part of a dot as the renderer moves it: what each sample draws, to the number, and the sorts made. */
  type Still = { drawn: string[]; listed: string[][]; sorts: number };
  const still = (h: ReturnType<typeof harness>, counted: number, between?: (i: number) => void): Still => {
    const from = needlesSort.made;
    const drawn: string[] = [];
    const listed: string[][] = [];
    for (let i = 0; i < SAMPLES; i += 1) {
      const [ox, oy] = pixelJitter(i, SAMPLES);
      h.camera.setViewOffset(3840, 2160, ox, oy, 3840, 2160);
      between?.(i);
      h.sample(i / SAMPLES, counted);
      drawn.push(h.drawn());
      listed.push(h.listed());
    }
    h.camera.clearViewOffset();
    return { drawn, listed, sorts: needlesSort.made - from };
  };
  /** The same still by both ways at the lens `z` metres off: sorted once, and at every sample. */
  const both = (words: readonly string[], z: number): { once: Still; every: Still } => {
    const run = (every: boolean) => {
      needlesSort.every = every;
      const h = harness(words);
      try {
        h.stand(z);
        h.move(FIRST);
        h.rest(FIRST);
        return still(h, FIRST);
      } finally {
        h.dispose();
        needlesSort.every = false;
      }
    };
    return { once: run(false), every: run(true) };
  };

  /** The shoots two lists draw otherwise: in one alone, or in another make (such a shoot counts once). */
  const otherwise = (a: readonly string[], b: readonly string[]): number => {
    const shootOf = (e: string): string => e.slice(e.lastIndexOf(':') + 1);
    const A = new Set(a);
    const B = new Set(b);
    const shoots = new Set<string>();
    for (const e of A) if (!B.has(e)) shoots.add(shootOf(e));
    for (const e of B) if (!A.has(e)) shoots.add(shootOf(e));
    return shoots.size;
  };

  it('at the first view a still of the pair sorted once is the still sorted at every sample, to the number', () => {
    const { once, every } = both(['needlespair'], 4.7);
    // Sorted at every sample: each sample's shift moves the picture's edge, so each is sorted. Once: the first alone.
    expect(every.sorts).toBe(SAMPLES);
    expect(once.sorts).toBe(1);
    for (let i = 0; i < SAMPLES; i += 1) expect(once.drawn[i], `sample ${i}`).toBe(every.drawn[i]);
    // And what is drawn is not empty: the needles stand.
    expect(once.listed[0]!.length).toBeGreaterThan(20000);
  }, 240000);

  it('where the fir crosses the picture\'s edge a few shoots of the thousands differ, and the first sample never', () => {
    // The reason: the lists are cut by the picture's edge with a margin. A shoot on the margin's line, outside the
    // picture, comes into the lists or leaves them by a sample's shift; under the cap it moves the cap's last shoot
    // between needles and a far card. Sorted once, every sample draws what the first drew.
    for (const z of [2.4, 1.5]) {
      const { once, every } = both(['needlespair'], z);
      expect(every.sorts, `z ${z}`).toBe(SAMPLES);
      expect(once.sorts, `z ${z}`).toBe(1);
      expect(once.drawn[0], `z ${z}`).toBe(every.drawn[0]);
      const told: number[] = [];
      for (let i = 0; i < SAMPLES; i += 1) {
        expect(once.drawn[i], `z ${z} sample ${i}`).toBe(once.drawn[0]);
        told.push(otherwise(once.listed[i]!, every.listed[i]!));
      }
      // Read on Dec 16: 0, 2, 2, 2 of 21,268 shoots at 2.4 m and 0, 3, 3, 0 of 17,263 at 1.5 m.
      expect(told[0], `z ${z}`).toBe(0);
      for (const n of told) expect(n, `z ${z}`).toBeLessThanOrEqual(4);
      expect(once.listed[0]!.length, `z ${z}`).toBeGreaterThan(15000);
    }
  }, 240000);

  it('with the ease the same: one share a frame, one sort a frame', () => {
    let clock = 1000;
    needlesEaseClock.now = () => clock;
    const run = (every: boolean) => {
      needlesSort.every = every;
      clock = 1000;
      const h = harness(['needlespair', 'needlesease']);
      try {
        h.move(FIRST);
        h.rest(FIRST);
        clock = 1100;
        return still(h, FIRST);
      } finally {
        h.dispose();
        needlesSort.every = false;
      }
    };
    const once = run(false);
    const every = run(true);
    expect(every.sorts).toBe(SAMPLES);
    expect(once.sorts).toBe(1);
    for (let i = 0; i < SAMPLES; i += 1) expect(once.drawn[i]).toBe(every.drawn[i]);
  }, 240000);

  it('a lens that moves within the frame, and another picture drawn between two samples, are sorted as before', () => {
    const h = harness(['needlespair']);
    try {
      h.move(FIRST);
      h.rest(FIRST);
      // A lens with an opening: the eye moves a hair at each sample.
      const moved = still(h, FIRST, (i) => {
        h.camera.position.set(0.0005 * i, 1.2, 4.7);
        h.camera.updateMatrixWorld(true);
      });
      expect(moved.sorts).toBe(SAMPLES);
      h.stand(4.7);
      // A picture that is not the frame's own (a mirror's) between the second and the third sample: the third is sorted anew.
      const mirrored = still(h, FIRST, (i) => {
        if (i !== 2) return;
        h.camera.userData.frameOwn = false;
        h.sample(i / SAMPLES, null);
        h.camera.userData.frameOwn = true;
      });
      // The first, the mirror's own (it draws the fir as it rides), and the third after it.
      expect(mirrored.sorts).toBe(3);
    } finally {
      h.dispose();
    }
  }, 240000);

  it('without the needles\' word, under the rows and in a kept frame every sample is sorted as before', () => {
    const plain = harness([]);
    try {
      plain.move(FIRST);
      plain.rest(FIRST);
      expect(still(plain, FIRST).sorts).toBe(SAMPLES);
    } finally {
      plain.dispose();
    }
    const low = harness(['needlespair'], 1440);
    try {
      low.move(FIRST);
      low.rest(FIRST);
      expect(still(low, FIRST).sorts).toBe(SAMPLES);
    } finally {
      low.dispose();
    }
    const h = harness(['needlespair']);
    try {
      h.move(FIRST);
      h.scene.userData.frameKept = true;
      expect(still(h, FIRST).sorts).toBe(SAMPLES);
    } finally {
      h.dispose();
    }
  }, 240000);
});

describe('the makes a rest alone draws are made at the opening (decision (769), point 3a)', () => {
  it('in the first own picture where the needles may stand each is drawn once with no shoot, and the frame is the fir as it rides', () => {
    const h = harness(['needlespair', 'needlesease']);
    try {
      // A picture that is not the frame's own makes nothing.
      h.camera.userData.frameOwn = false;
      h.move(1);
      expect(h.premade()).toEqual([]);
      // The first own picture, a moving one: the pair's make and the eased stop's, with no shoot; the frame's
      // shoots are the fir's as it rides.
      h.camera.userData.frameOwn = true;
      expect(h.move(FIRST)).toBe(h.rides());
      const made = h.premade();
      expect(made.length).toBeGreaterThan(0);
      expect(made.length % 2).toBe(0);
      for (const make of made) expect(make).toContain('NEARLAMP');
      expect(made.filter((make) => make.includes('NEAR_EASE')).length).toBe(made.length / 2);
      // Once: no frame after it makes them again, moving, at rest or kept.
      h.move(FIRST);
      h.rest(FIRST);
      h.kept();
      expect(h.premade()).toEqual(made);
    } finally {
      h.dispose();
    }
  }, 120000);

  it('the pair alone makes its one make; under the rows and without the needles\' word nothing is made', () => {
    const pair = harness(['needlespair']);
    try {
      pair.move(FIRST);
      expect(pair.premade().length).toBeGreaterThan(0);
      for (const make of pair.premade()) {
        expect(make).toContain('NEARLAMP');
        expect(make).not.toContain('NEAR_EASE');
      }
    } finally {
      pair.dispose();
    }
    const low = harness(['needlespair', 'needlesease'], N.rows - 1);
    try {
      low.move(FIRST);
      low.rest(FIRST);
      expect(low.premade()).toEqual([]);
    } finally {
      low.dispose();
    }
    // (A harness sets words on and none off: the two are taken off by hand for the fir without them.)
    setLook('needlespair', false);
    setLook('needlesease', false);
    const none = harness([]);
    try {
      none.move(FIRST);
      none.rest(FIRST);
      expect(none.premade()).toEqual([]);
    } finally {
      none.dispose();
    }
  }, 120000);
});

describe("the loop's mark on the scene: a frame is at rest or in a move by the page's word, not by its samples (decisions (835), points 8 to 10, and (849), point 9)", () => {
  // The pin was three words (kept, rest, move) at 68b75a04; the fourth, finest, is the interface builder's word for
  // a desk page's rest (agreed by mail, 5:03 PM MT on the 16th), so the pin is four.
  // And a word the fir does not know was no mark (null, the old way) at 68b75a04; it is a move by decision (857), point 3.
  it('reads four words; no mark is no mark; a word it does not know is a move', () => {
    expect([restMarkOf('kept'), restMarkOf('finest'), restMarkOf('rest'), restMarkOf('move')]).toEqual(['kept', 'finest', 'rest', 'move']);
    for (const none of [undefined, null]) expect(restMarkOf(none)).toBeNull();
    for (const other of [true, false, 1, '', 'still', 'REST', 'FINEST', 'fine', 'finer']) expect(restMarkOf(other)).toBe('move');
  });

  it('a word the fir does not know is drawn as a move, through every sample and after a rest (decision (857), point 3)', () => {
    const h = harness(['needlesfar']);
    try {
      h.scene.userData.frameRest = 'move';
      expect(h.move(FIRST)).toBe(h.rides());
      const moving = h.drawn();
      // A rest of two samples stands; a frame no loop marked after it would be at rest still.
      h.scene.userData.frameRest = 'rest';
      expect(h.rest(FIRST)).toEqual([2 * N.most, 2 * N.most]);
      // The unknown word: the fir as it rides in both samples, where the old way made the second a rest's beginning.
      h.scene.userData.frameRest = 'finer';
      expect(h.rest(FIRST + 2 * N.most * EXTRA)).toEqual([h.rides(), h.rides()]);
      expect(h.drawn()).toBe(moving);
      expect(h.scene.userData.frameRest).toBeUndefined();
    } finally {
      h.dispose();
    }
  }, 120000);

  it("the mark finest is a rest in High's make whatever the level asks; the mark rest is a rest in the level's own make (decision (835), point 10)", () => {
    // Restated for the word restlift (decision (1182)), the fifty-third under all: with it a level under High lifts
    // its rest (more thin needles than its move, never High's study); without it every line stands as it stood.
    for (const lifted of [true, false]) restAndFinest(lifted);
  }, 240000);
  const restAndFinest = (lifted: boolean): void => {
    // Restated for the on state of the trial word liftlow (decision (1240), points C 1 and C 2): under High the thin
    // make as it rides and the lift at rest stand with that word alone, so the word is named and every line below
    // stands as it stood. The level without the word: the block named for that word in tests/look-restlift.test.ts.
    // Restated for the on state of the trial word liftsmall (decision (1287), point 2): the lift's least measure
    // stands above every picture, so the lift at rest stands with that word alone and the word is named here too.
    const h = harness(['needlesfar', 'liftlow', 'liftsmall'], 2160, lifted ? [] : ['restlift']);
    const levels = config.levels;
    const mark = (word: string): void => {
      h.scene.userData.frameRest = word;
    };
    // Two marked moves: the first ends the cap that stood, the second counts the page as it rides.
    const moved = (): string => {
      mark('move');
      h.move(FIRST + 2 * N.most * EXTRA);
      mark('move');
      h.move(FIRST);
      return h.drawn();
    };
    try {
      // At High the two words are one picture.
      const movingHigh = moved();
      mark('rest');
      expect(h.move(FIRST)).toBe(2 * N.most);
      const high = h.drawn();
      expect(high).not.toBe(movingHigh);
      expect(moved()).toBe(movingHigh);
      mark('finest');
      expect(h.move(FIRST)).toBe(2 * N.most);
      expect(h.drawn()).toBe(high);
      expect(h.scene.userData.frameRest).toBeUndefined();
      for (const level of ['medium', 'low'] as const) {
        const ask = levels[level].maxTriangles / levels.high.maxTriangles;
        expect(ask).toBeLessThan(1);
        h.detail(ask);
        // The level's own move: fewer close shoots than High's.
        const moving = moved();
        expect(moving).not.toBe(movingHigh);
        // The mark rest: the level's own make, which takes no needles where far cards stand.
        mark('rest');
        h.move(FIRST);
        // The lift goes by the page's count against High's bound at every level (decision (1187), point A 1).
        if (lifted) {
          expect(h.drawn()).not.toBe(moving);
          expect(h.drawn()).not.toBe(high);
          expect(Number(h.drawn().split(':')[0])).toBeGreaterThan(Number(moving.split(':')[0]));
        } else expect(h.drawn()).toBe(moving);
        // The mark finest: High's rest, to the shoot, in a frame of one sample and in both samples of two.
        moved();
        mark('finest');
        expect(h.move(FIRST)).toBe(2 * N.most);
        expect(h.drawn()).toBe(high);
        moved();
        mark('finest');
        expect(h.rest(FIRST)).toEqual([2 * N.most, 2 * N.most]);
        expect(h.drawn()).toBe(high);
        // A picture that is not the frame's own (a mirror's) keeps the level's ask in a finest frame.
        h.camera.userData.frameOwn = false;
        h.move(null);
        expect(h.drawn()).toBe(moving);
        h.camera.userData.frameOwn = true;
        // The very next marked move is the level's own again.
        expect(moved()).toBe(moving);
        // The capture's kept frame stands over it: the level's own make.
        mark('finest');
        h.kept();
        expect(h.drawn()).toBe(moving);
        // And a frame no loop marked after a finest one is read the old way, in the level's own make.
        moved();
        mark('finest');
        h.move(FIRST);
        expect(h.drawn()).toBe(high);
        h.rest(FIRST + 2 * N.most * EXTRA);
        expect(h.drawn()).toBe(moving);
        h.detail(1);
      }
    } finally {
      h.dispose();
    }
  };

  it('a frame of one sample marked at rest takes the needles at once, and a marked move keeps the fir as it rides through every sample', () => {
    const h = harness(['needlesfar']);
    const mark = (word: string): void => {
      h.scene.userData.frameRest = word;
    };
    try {
      // A move of one sample, marked: the fir as it rides, as without the mark; the mark is taken off as it is read.
      mark('move');
      expect(h.move(FIRST)).toBe(h.rides());
      expect(h.scene.userData.frameRest).toBeUndefined();
      const moving = h.drawn();
      // A slow page's rest, frames of ONE sample: the needles stand in the first of them, by the count the move left.
      // (Without the mark a frame of one sample was a moving one, whatever came before it.)
      mark('rest');
      expect(h.move(FIRST)).toBe(2 * N.most);
      mark('rest');
      expect(h.move(FIRST + 2 * N.most * EXTRA)).toBe(2 * N.most);
      // A marked move after it is answered by the very next frame in the moving make, and ends the cap that stood.
      mark('move');
      expect(h.move(FIRST + 2 * N.most * EXTRA)).toBe(h.rides());
      expect(h.drawn()).toBe(moving);
      // A marked move of two samples stays a move: its second sample is no rest's beginning.
      mark('move');
      expect(h.rest(FIRST)).toEqual([h.rides(), h.rides()]);
      // A marked rest of two samples: one cap, both samples.
      mark('rest');
      expect(h.rest(FIRST)).toEqual([2 * N.most, 2 * N.most]);
      // A frame no loop marked is read the old way: after a frame of two samples it is at rest still, then a move.
      expect(h.move(FIRST + 2 * N.most * EXTRA)).toBe(2 * N.most);
      expect(h.move(NEAREST)).toBe(h.rides());
      // A word the fir does not know is a move.
      mark('still');
      expect(h.move(NEAREST)).toBe(h.rides());
      expect(h.scene.userData.frameRest).toBeUndefined();
    } finally {
      h.dispose();
    }
  }, 120000);

  it("the capture's kept frame stands over the loop's mark", () => {
    const h = harness(['needlesfar']);
    try {
      h.scene.userData.frameRest = 'move';
      expect(h.kept()).toBe(2 * N.kept);
      expect(h.scene.userData.frameRest).toBeUndefined();
      expect(h.scene.userData.frameKept).toBe(false);
      // The loop's own word kept is read as a kept frame too.
      h.scene.userData.frameRest = 'kept';
      expect(h.move(FIRST)).toBe(2 * N.kept);
    } finally {
      h.dispose();
    }
  }, 120000);

  it('the eased stop begins in the first marked frame of a rest, with no shoot come in, and goes by the clock', () => {
    let clock = 1000;
    needlesEaseClock.now = () => clock;
    const h = harness(['needlespair', 'needlesease']);
    const mark = (word: string): void => {
      h.scene.userData.frameRest = word;
    };
    try {
      mark('move');
      const rides = h.move(FIRST);
      expect(rides).toBe(h.rides());
      // The rest's first frame, one sample: the fir as it rides, the ease begun at share 0.
      mark('rest');
      expect(h.move(FIRST)).toBe(rides);
      expect(h.eased().share).toBe(0);
      // The frames after it, each of one sample, by the clock: more shoots each, never fewer.
      let before = rides;
      for (const ms of [50, 125, 240]) {
        clock = 1000 + ms;
        mark('rest');
        const n = h.move(FIRST + (before - rides) * EXTRA);
        expect(n).toBeGreaterThan(before);
        expect(h.eased().share).toBeCloseTo(needlesEaseShare(ms), 12);
        before = n;
      }
      // Past the ease the rest is whole.
      clock = 1000 + 10 * F.needlesEase.ms;
      mark('rest');
      expect(h.move(FIRST + (before - rides) * EXTRA)).toBe(2 * N.most);
      // A marked move ends it at once; the rest after it begins anew at share 0.
      mark('move');
      expect(h.move(FIRST + 2 * N.most * EXTRA)).toBe(rides);
      mark('rest');
      expect(h.move(FIRST)).toBe(rides);
      expect(h.eased().share).toBe(0);
    } finally {
      h.dispose();
    }
  }, 120000);
});
