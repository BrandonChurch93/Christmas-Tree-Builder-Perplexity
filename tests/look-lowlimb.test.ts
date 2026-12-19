// The limbs and stems at Low's rest and on its move (decisions (1744), point 6, and (1748), points 2 to 4;
// lookSettings.ts, the words lowlimb and lowmove). MEASURED Dec 19 in a software browser at a phone's size: at Low the
// stems and the limb's tubes under the shoots stood red-brown, for Low's ask lies under the near band and under
// High's. With lowlimb, the frame's own picture of a rest the page's loop marked takes High's ask for its limbs
// (build.ts) and High's paint for its stems (fraser.ts); with lowmove a marked move takes the same, so no colour
// changes at a touch and a desk page at Low, which rests marked move, is served. Held here: both words of the word
// all; neither, the rest alone and both told apart; a kept frame, a frame no loop marked, a mirror's picture, Medium
// and High as without the words; and no triangle more.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookFromAddress, lookLeftOut, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { sampleShare } from '../src/core/samplePattern';
import { phoneMark, restWay } from '../src/app/rest';
import { loadConfig } from '../src/core/config';
import { buildTree } from '../src/world/tree/build';
import { lowFrame, lowLimbed } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';

const F = lookSettings.fraser;
const LOW = config.levels.low.maxTriangles / config.levels.high.maxTriangles;
const MEDIUM = config.levels.medium.maxTriangles / config.levels.high.maxTriangles;

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_TRIALS, ...LOOK_KEPT] as const) setLook(word, false);
  lookFromAddress('');
  sampleShare.value = 0;
});

type Marks = { kept?: boolean; rest?: string };
type Less = 'highclothe' | 'hightwig' | 'restlimb' | 'lowmove';
/** One picture: the limbs' drawing, the stems' wood colours and lamp share, and the triangles asked of the card. */
type Seen = { limbs: 'whole' | 'two' | 'both' | 'none'; wood: string; lamp: number; triangles: number };

const trianglesOf = (g: THREE.BufferGeometry): number => {
  const all = g.index ? g.index.count : g.getAttribute('position').count;
  const one = Math.min(all - g.drawRange.start, g.drawRange.count) / 3;
  return one * ((g as THREE.InstancedBufferGeometry).isInstancedBufferGeometry ? (g as THREE.InstancedBufferGeometry).instanceCount : 1);
};

/** A fir with the words of the word all, the word lowlimb as said (null: as the word all has it) and less the words named, in a scene, at a level's ask. */
const firWith = (word: boolean | null, detail: number, less: readonly Less[] = []) => {
  setLook('fraser', true);
  for (const w of LOOK_WITH_ALL) setLook(w, true);
  for (const w of less) setLook(w, false);
  if (word !== null) setLook('lowlimb', word);
  const built = buildTree(growTree('fraser', 7.5, config.seed));
  built.setDetail(detail);
  const scene = new THREE.Scene();
  scene.add(built.group);
  scene.updateMatrixWorld(true);
  const whole = built.group.getObjectByName('tree limbs') as THREE.Mesh;
  const old = built.group.getObjectByName('tree limbs (old wood)') as THREE.Mesh;
  const shoot = built.group.getObjectByName('tree limbs (shoot wood)') as THREE.Mesh;
  const needles = built.group.getObjectByName('fraser twigs') as THREE.Mesh;
  const found = new Set<THREE.ShaderMaterial>();
  let triangles = 0;
  /** A renderer that draws nothing and keeps what the fir asks of it. */
  const renderer = {
    info: { autoReset: true, render: { triangles: 0 } },
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(780, 1688),
    getContextAttributes: () => ({ antialias: false }),
    render: () => undefined,
    renderBufferDirect: (_c: unknown, _s: unknown, geometry: THREE.BufferGeometry, material: THREE.ShaderMaterial) => {
      found.add(material);
      triangles += trianglesOf(geometry);
    },
  } as unknown as THREE.WebGLRenderer;
  const own = new THREE.PerspectiveCamera(30, 390 / 844, 0.05, 60);
  own.position.set(0.4, 1.6, 1.1);
  own.lookAt(0, 1.5, 0);
  own.updateMatrixWorld(true);
  own.userData.frameOwn = true;
  const mirror = own.clone();
  mirror.userData.frameOwn = false;
  /**
   * One picture of the scene as the renderer goes through it: the scene is told first, then each mesh that is to be
   * drawn. With `marks` the page (or the capture) has set the scene's marks for a new frame, and the picture is its
   * first sample; without, it is a later sample of the frame before. `eye`: the frame's own camera or a mirror's.
   */
  const picture = (marks: Marks | null, needlesFirst = true, eye: 'own' | 'mirror' = 'own'): Seen => {
    const camera = eye === 'own' ? own : mirror;
    if (marks) {
      scene.userData.frameKept = marks.kept === true;
      scene.userData.frameRest = marks.rest;
    }
    sampleShare.value = marks ? 0 : 0.25;
    found.clear();
    triangles = 0;
    const draw = (mesh: THREE.Mesh): void => mesh.onBeforeRender(renderer, scene, camera, mesh.geometry, mesh.material as THREE.Material, null as never);
    scene.onBeforeRender(renderer, scene, camera, null as never, null as never, null as never);
    expect(old.visible).toBe(shoot.visible);
    const limbs = whole.visible ? (old.visible ? 'both' : 'whole') : old.visible ? 'two' : 'none';
    const shown = [whole, old, shoot].filter((m) => m.visible);
    if (needlesFirst) draw(needles);
    for (const m of shown) draw(m);
    if (!needlesFirst) draw(needles);
    // No mesh of the limbs changes its mind while the picture is drawn.
    expect([whole, old, shoot].filter((m) => m.visible)).toEqual(shown);
    const all = [...found];
    expect(all.length).toBeGreaterThan(0);
    const first = all[0]!;
    for (const m of all) expect(m.uniforms.uStemLamp!.value).toBe(first.uniforms.uStemLamp!.value);
    const wood = [first.uniforms.uStem!.value, first.uniforms.uStemDark!.value, first.uniforms.uYoungWood!.value] as THREE.Vector3[];
    for (const m of shown) triangles += trianglesOf(m.geometry);
    return { limbs, wood: wood.map((c) => c.toArray().map((n) => n.toFixed(6)).join(',')).join(' '), lamp: first.uniforms.uStemLamp!.value as number, triangles };
  };
  return { built, picture, limbTriangles: { whole: trianglesOf(whole.geometry), old: trianglesOf(old.geometry), shoot: trianglesOf(shoot.geometry) } };
};

/** Frames of every kind in a row, each with two later samples. */
const ROW: readonly Marks[] = [{ rest: 'move' }, { rest: 'rest' }, { rest: 'finest' }, { rest: 'move' }, { kept: true }, { kept: true, rest: 'rest' }, {}, { rest: 'rest' }, { kept: true, rest: 'finest' }, { rest: 'rest' }, {}, { rest: 'move' }, { kept: true, rest: 'move' }, { rest: 'move' }, {}];
/** The frames of the row lowlimb is for: a rest the page's loop marked, plain or finest, and not a kept one. */
const RESTS = ROW.map((m) => m.kept !== true && (m.rest === 'rest' || m.rest === 'finest'));
/** The frames lowmove adds: a move the page's loop marked, and not a kept one. */
const MOVES = ROW.map((m) => m.kept !== true && m.rest === 'move');
const row = (word: boolean | null, detail: number, needlesFirst: boolean, less: readonly Less[] = []): Seen[] => {
  const fir = firWith(word, detail, less);
  const out: Seen[] = [];
  for (const marks of ROW) out.push(fir.picture(marks, needlesFirst), fir.picture(null, needlesFirst), fir.picture(null, needlesFirst));
  fir.built.dispose();
  return out;
};
const frameOf = (seen: readonly Seen[], i: number): Seen[] => seen.slice(3 * i, 3 * i + 3);
const look = (seen: Seen): { limbs: string; wood: string; lamp: number } => ({ limbs: seen.limbs, wood: seen.wood, lamp: seen.lamp });

/** High's own drawing of a rest its loop marked: the paint and the limbs the words hand down. */
const highRest = (less: readonly Less[] = []): Seen => {
  const fir = firWith(null, 1, less);
  const seen = fir.picture({ rest: 'rest' });
  fir.built.dispose();
  return seen;
};
/** The level's bare make: a kept frame, which no paint of a live page reaches. */
const bare = (detail: number): Seen => {
  const fir = firWith(false, detail);
  const seen = fir.picture({ kept: true });
  fir.built.dispose();
  return seen;
};
const painted = (high: Seen): { limbs: string; wood: string; lamp: number } => ({ limbs: 'two', wood: high.wood, lamp: high.lamp });
const asBare = (low: Seen): { limbs: string; wood: string; lamp: number } => ({ limbs: 'whole', wood: low.wood, lamp: 1 });

describe('the limbs and stems at Low stand behind the words lowlimb and lowmove (decisions (1744), point 6, and (1748), point 3)', () => {
  it('are trial words, off from the start, not kept, and words of the word all; all less a word takes that one off', () => {
    for (const word of ['lowlimb', 'lowmove'] as const) {
      expect(LOOK_TRIALS).toContain(word);
      expect(LOOK_KEPT).not.toContain(word);
      expect(LOOK_WITH_ALL).toContain(word);
      expect(lookOn(word)).toBe(false);
      expect(lookAsked(['all'])).toContain(word);
      expect(lookLeftOut(['all', `-${word}`])).toEqual([word]);
      lookFromAddress('?look=all');
      expect(lookOn(word)).toBe(true);
      lookFromAddress(`?look=all,-${word}`);
      expect(lookOn(word)).toBe(false);
      expect(lookOn(word === 'lowlimb' ? 'lowmove' : 'lowlimb')).toBe(true);
      for (const w of LOOK_TRIALS) setLook(w, false);
    }
  });

  it('act on the fir alone, at an ask under the near band: Low, and neither Medium nor High; a move only with lowmove, a kept frame never', () => {
    expect(LOW).toBeLessThan(F.nearClothe.fromDetail);
    expect(MEDIUM).toBeGreaterThanOrEqual(F.nearClothe.fromDetail);
    expect(lowLimbed(LOW, true)).toBe(false);
    expect([lowFrame('rest'), lowFrame('finest'), lowFrame('move'), lowFrame('kept')]).toEqual([true, true, false, false]);
    setLook('lowmove', true);
    expect(lowLimbed(LOW, true)).toBe(false);
    expect([lowFrame('rest'), lowFrame('finest'), lowFrame('move'), lowFrame('kept')]).toEqual([true, true, true, false]);
    setLook('lowlimb', true);
    expect(lowLimbed(LOW, true)).toBe(true);
    expect(lowLimbed(LOW, false)).toBe(false);
    expect(lowLimbed(F.nearClothe.fromDetail, true)).toBe(false);
    expect(lowLimbed(MEDIUM, true)).toBe(false);
    expect(lowLimbed(1, true)).toBe(false);
  });

  // THE ROW THAT PINS BOTH WORDS. Under the word all alone, no word named, Low's marked rest AND its marked move are
  // drawn with the two meshes and with High's paint on the stems, in every sample; every other frame (a kept one,
  // one no loop marked) is the picture of all less lowlimb.
  it('under the word all alone draws Low\'s marked rest and its marked move with the two meshes and High\'s paint, and every other frame as all less lowlimb', () => {
    const high = highRest();
    const low = bare(LOW);
    expect(high.limbs).toBe('two');
    expect(high.lamp).toBe(F.highClothe.lamp);
    expect(low.limbs).toBe('whole');
    expect(low.lamp).toBe(1);
    expect(high.wood).not.toBe(low.wood);
    expect(RESTS.filter((r) => r)).toHaveLength(4);
    expect(MOVES.filter((r) => r)).toHaveLength(4);
    for (const needlesFirst of [true, false]) {
      const all = row(null, LOW, needlesFirst);
      const less = row(false, LOW, needlesFirst);
      expect(all).toEqual(row(true, LOW, needlesFirst));
      ROW.forEach((_m, i) => {
        if (!RESTS[i] && !MOVES[i]) {
          expect(frameOf(all, i)).toEqual(frameOf(less, i));
          for (const seen of frameOf(all, i)) expect(look(seen)).toEqual(asBare(low));
        } else for (const seen of frameOf(all, i)) expect(look(seen)).toEqual(painted(high));
      });
    }
  });

  // THE ROW THAT PINS THE REST ALONE (the first commit's state, 6a6def7d): all less lowmove.
  it('with all less lowmove draws Low\'s marked rest so and leaves its move bare, as every kept frame and every frame no loop marked', () => {
    const high = highRest();
    const low = bare(LOW);
    for (const needlesFirst of [true, false]) {
      const rest = row(null, LOW, needlesFirst, ['lowmove']);
      ROW.forEach((_m, i) => {
        for (const seen of frameOf(rest, i)) expect(look(seen)).toEqual(RESTS[i] ? painted(high) : asBare(low));
      });
    }
  });

  it('lowmove without lowlimb does nothing: neither word and lowmove alone are one picture, frame for frame', () => {
    for (const needlesFirst of [true, false]) expect(row(false, LOW, needlesFirst)).toEqual(row(false, LOW, needlesFirst, ['lowmove']));
  });

  it('with lowlimb off draws Low\'s plain rest and its move as today: the one mesh and the bare stems, in every sample', () => {
    const low = bare(LOW);
    for (const needlesFirst of [true, false]) {
      const less = row(false, LOW, needlesFirst);
      ROW.forEach((m, i) => {
        if (m.rest === 'finest' && m.kept !== true) return;
        for (const seen of frameOf(less, i)) expect(look(seen)).toEqual(asBare(low));
      });
    }
  });

  // A DESK PAGE AT LOW (decision (1748), point 4). It rests as it moves: every frame of it, moving or still, is
  // marked move (src/app/rest.ts, restWay), whether the address names the level or not. A touch page's frame is
  // marked rest or move (phoneMark). With both words every such frame is served, from the first on.
  it('serves a desk page at Low whole: its only mark is move, and a run of moves is painted in every frame from the first', () => {
    const levels = loadConfig().levels;
    for (const named of [false, true]) for (const sharp of [false, true]) expect(restWay(levels, { level: 'low', sharp }, { named, sharp: true, devicePixelRatio: 2 }).map((m) => m.mark)).toEqual(['move']);
    for (const asked of [1, 2, 4]) for (const resting of [false, true]) expect(['rest', 'move']).toContain(phoneMark(asked, resting, LOW));
    const high = highRest();
    const low = bare(LOW);
    const desk = firWith(null, LOW);
    for (let i = 0; i < 6; i += 1) expect(look(desk.picture({ rest: 'move' }, i % 2 === 0))).toEqual(painted(high));
    desk.built.dispose();
    const restOnly = firWith(null, LOW, ['lowmove']);
    for (let i = 0; i < 6; i += 1) expect(look(restOnly.picture({ rest: 'move' }, i % 2 === 0))).toEqual(asBare(low));
    restOnly.built.dispose();
    // A touch page: move, rest, move. No frame of it changes colour with both words.
    const touch = firWith(null, LOW);
    for (const rest of ['move', 'rest', 'rest', 'move', 'move', 'rest']) expect(look(touch.picture({ rest }))).toEqual(painted(high));
    touch.built.dispose();
  });

  it('draw no triangle more or less: the two meshes hold the whole mesh\'s, and the fir is asked the same in every frame', () => {
    const fir = firWith(true, LOW);
    expect(fir.limbTriangles.whole).toBeGreaterThan(0);
    expect(fir.limbTriangles.old + fir.limbTriangles.shoot).toBe(fir.limbTriangles.whole);
    fir.built.dispose();
    for (const needlesFirst of [true, false]) {
      const both = row(true, LOW, needlesFirst, ['restlimb']);
      const rest = row(true, LOW, needlesFirst, ['restlimb', 'lowmove']);
      const off = row(false, LOW, needlesFirst, ['restlimb']);
      expect(both.map((s) => s.triangles)).toEqual(off.map((s) => s.triangles));
      expect(rest.map((s) => s.triangles)).toEqual(off.map((s) => s.triangles));
      expect(both.every((s) => s.triangles > 0)).toBe(true);
      expect(both.filter((s, i) => s.limbs !== off[i]!.limbs)).toHaveLength(24);
      expect(rest.filter((s, i) => s.limbs !== off[i]!.limbs)).toHaveLength(12);
    }
  });

  it('leave Medium and High as without them, picture for picture', () => {
    for (const detail of [MEDIUM, 1]) for (const needlesFirst of [true, false]) expect(row(true, detail, needlesFirst)).toEqual(row(false, detail, needlesFirst, ['lowmove']));
  });

  it('leave a mirror\'s picture of a marked rest and of a marked move to the level\'s ask, limbs and stems', () => {
    const low = bare(LOW);
    const high = highRest();
    for (const rest of ['rest', 'move']) {
      const fir = firWith(true, LOW);
      expect(look(fir.picture({ rest }, true, 'mirror'))).toEqual(asBare(low));
      expect(look(fir.picture({ rest }, true, 'own'))).toEqual(painted(high));
      expect(look(fir.picture(null, true, 'mirror'))).toEqual(asBare(low));
      expect(look(fir.picture(null, true, 'own'))).toEqual(painted(high));
      expect(look(fir.picture(null, false, 'mirror'))).toEqual(asBare(low));
      expect(look(fir.picture(null, false, 'own'))).toEqual(painted(high));
      fir.built.dispose();
    }
  });

  it('give only what High\'s ask gives: nothing without highclothe, and without hightwig the paint and the one mesh', () => {
    const low = bare(LOW);
    for (const seen of row(true, LOW, true, ['highclothe'])) expect(look(seen)).toEqual(asBare(low));
    const high = highRest(['hightwig']);
    expect(high.limbs).toBe('whole');
    const seen = row(true, LOW, true, ['hightwig']);
    ROW.forEach((_m, i) => {
      for (const s of frameOf(seen, i)) expect({ limbs: s.limbs, wood: s.wood }).toEqual(RESTS[i] || MOVES[i] ? { limbs: 'whole', wood: high.wood } : { limbs: 'whole', wood: low.wood });
    });
  });
});
