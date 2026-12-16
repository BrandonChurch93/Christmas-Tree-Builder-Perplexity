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
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { sampleShare } from '../src/core/samplePattern';
import { buildFraserTwigs, needlesFarBody, needlesFarMost, thinStudyOf } from '../src/world/tree/fraser';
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
    expect(N).toEqual({ rows: 1800, most: 4300, body: { density: 800, widen: 1.9, long: 1.3, lie: 10, foot: true }, byDots: { from: 2 }, bound: 2600000, spare: 40000, step: 100, least: 1600, fresh: 0.05 });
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
      for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL, ...words] as const) setLook(word as never, true);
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
    expect(text).toContain('placed += aBody * (1.0 - mix(bodyWide, bodyLong, aNeedle.y));');
    // Every line of the rule in the drawing stands behind its own switch.
    expect(text.match(/#ifdef BODY_BY_DOTS/g)).toHaveLength(3);
    expect(text.match(/aBody|uBodyDots|bodyWide\b|bodyLong|bodyWiden/g)!.length).toBeGreaterThan(8);
  }, 180000);
});
