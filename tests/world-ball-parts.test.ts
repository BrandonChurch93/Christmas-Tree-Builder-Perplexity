// The balls' one drawing sent in parts (src/world/ornaments/parts.ts; the mend of Dec 29, 2026: the white page on
// Windows). Chrome on Windows hands a WebGL program to Microsoft's shader compiler, and the balls' one text ran it
// out of stack; the same text in five parts links there (MEASURED, GitHub run 52640631794). So these tests hold
// the parts to what was linked: each part is the whole text with the lines below replaced and nothing else, in
// every state of the words that change the text; a corner of a ball is drawn by exactly one part, the one its
// finish names; and both draws of the balls (the frame's own and the floor's second camera) hand every batch its
// part's program, its own balls and its own run of triangles. No picture is drawn here: a renderer that only
// writes down what it is asked stands in for the graphics card.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { sampleShare } from '../src/core/samplePattern';
import { ballShape } from '../src/world/ornaments/ballShape';
import { BALL_FINISHES, OWN_TRIALS, ballFragment, ballVertex, buildRealBalls, disposePictures, finishNumber, setOwnTrials, type PlacedBall } from '../src/world/ornaments/balls';
import {
  CAP_CURES, agedBrassOn, ballGleamOn, capCureOn, capMetalOn, fineRoomOn, flakeHueOn, hookGlintOn, nearPitsOn,
  setAgedBrassLook, setBallGleamLook, setCapCure, setCapMetalLook, setFineRoomLook, setFlakeHueLook, setHookGlintLook, setNearPitsLook,
} from '../src/world/ornaments/ornamentSettings';
import { BALL_PARTS, PART_CORNERS, PART_NAMES, glassPartOf, partFragment, partVertex, runsOf, type BallPart, type Part } from '../src/world/ornaments/parts';
import { boxSpace } from '../src/world/ornaments/roomSpace';

// The lines of the whole text that a part answers, and the answers, written out here as they were linked on
// Windows (the side branch check/render-hosts-1229, mkpairs.mjs, pairs a1 to a5), not read from parts.ts.
const GLITTER = 'if (vWhat.x < 0.5 && vWhat.z > 1.5 && vWhat.z < 2.5) {';
const SATIN = '} else if (vWhat.x < 0.5 && vWhat.z > 0.5 && vWhat.z < 1.5) {';
const GLASS = '} else if (vWhat.x < 0.5) {';
const SHAPED = 'if (vWhat.x < 0.5 && abs(vShape.w) > 0.5) {';
const GLOW = 'if (vWhat.x < 0.5 && uOwn < 0.5 && uCrown.a > 0.0) firGlow';
const SHEET = 'bool sheet = vWhat.x < 1.5;';
const STEEL = 'bool steel = vWhat.x > 2.5;';
const CUP = 'bool cup = sheet && vWhat.x > 1.125;';
const PLACED = '  gl_Position = projectionMatrix * viewMatrix * world;\n}';

type Change = readonly [line: string, by: string];
const finishes = (glitter: boolean, satin: boolean, glass: boolean): Change[] => [[GLITTER, `if (${glitter}) {`], [SATIN, `} else if (${satin}) {`], [GLASS, `} else if (${glass}) {`]];
const OF_GLASS: Change[] = [[SHAPED, 'if (abs(vShape.w) > 0.5) {'], [GLOW, 'if (uOwn < 0.5 && uCrown.a > 0.0) firGlow']];
const OF_METAL: Change[] = [[SHAPED, 'if (false) {'], [GLOW, 'if (false) firGlow']];
const CHANGES: Record<Part, Change[]> = {
  glitter: [...OF_GLASS, ...finishes(true, false, false)],
  satin: [...OF_GLASS, ...finishes(false, true, false)],
  glass: [...OF_GLASS, ...finishes(false, false, true)],
  metal: [...OF_METAL, ...finishes(false, false, false), [STEEL, 'const bool steel = false;']],
  hook: [...OF_METAL, ...finishes(false, false, false), [SHEET, 'const bool sheet = false;'], [STEEL, 'const bool steel = true;'], [CUP, 'const bool cup = false;']],
};
const CORNERS: Record<BallPart, string> = {
  glitter: 'mat < 0.5 && b.w > 1.5 && b.w < 2.5',
  satin: 'mat < 0.5 && b.w > 0.5 && b.w < 1.5',
  glass: 'mat < 0.5 && !(b.w > 1.5 && b.w < 2.5) && !(b.w > 0.5 && b.w < 1.5)',
  metal: '!(mat < 0.5)',
};
const PARTS: Part[] = [...BALL_PARTS, 'hook'];

const times = (text: string, line: string): number => text.split(line).length - 1;

/** The whole text with a part's lines replaced, each found once; the fir's glow stands in the text only with the balls' gleam. */
function expected(whole: string, part: Part): { text: string; changed: number } {
  let text = whole;
  let changed = 0;
  for (const [line, by] of CHANGES[part]) {
    const n = times(text, line);
    if (line === GLOW && n === 0) continue;
    expect(n, `"${line}" in the whole text`).toBe(1);
    text = text.replace(line, () => by);
    changed += 1;
  }
  return { text, changed };
}

/** How many lines of two texts of the same length in lines differ. */
function linesApart(a: string, b: string): number {
  const [x, y] = [a.split('\n'), b.split('\n')];
  expect(y.length).toBe(x.length);
  return x.filter((line, i) => line !== y[i]).length;
}

// Every word that changes the fragment text (balls.ts, `frag`), each with how it is read and how it is set.
const WORDS: [string, () => boolean, (on: boolean | null) => void][] = [
  ['the balls\' gleam', ballGleamOn, setBallGleamLook],
  ['the flake\'s hue', flakeHueOn, setFlakeHueLook],
  ['the hook\'s glint', hookGlintOn, setHookGlintLook],
  ['the aged brass', agedBrassOn, setAgedBrassLook],
  ['the cap as metal', capMetalOn, setCapMetalLook],
  ['the near pits', nearPitsOn, setNearPitsLook],
  ['the fine room', fineRoomOn, setFineRoomLook],
  ...CAP_CURES.map((cure): [string, () => boolean, (on: boolean | null) => void] => [`the cap's cure ${cure}`, () => capCureOn(cure), (on) => setCapCure(cure, on)]),
];

function wordsBack(): void {
  for (const [, , set] of WORDS) set(null);
  setOwnTrials(null);
}

/** What holds of the five parts of one whole text. */
function held(whole: string): void {
  const made = PARTS.map((part) => partFragment(whole, part));
  PARTS.forEach((part, i) => {
    const want = expected(whole, part);
    expect(made[i], `the part ${part}`).toBe(want.text);
    // Nothing but the answered lines differs, and each of them does.
    expect(linesApart(whole, made[i]!), `the lines the part ${part} changes`).toBe(want.changed);
    expect(made[i]).not.toBe(whole);
    // The same text again for the same ask: one program on the graphics card for every batch of a part.
    expect(partFragment(whole, part)).toBe(made[i]);
  });
  expect(new Set(made).size).toBe(PARTS.length);
  // Each part keeps one branch of the glass, or none: the questions of the other parts are answered where they stood.
  for (const [i, part] of PARTS.entries()) {
    for (const line of [GLITTER, SATIN, GLASS, SHAPED]) expect(times(made[i]!, line), `"${line}" left in the part ${part}`).toBe(0);
    expect(times(made[i]!, 'if (true) {'), `the branches the part ${part} keeps`).toBe(part === 'metal' || part === 'hook' ? 0 : 1);
  }
}

describe('the parts of the balls\' one drawing, as text', () => {
  afterEach(wordsBack);

  it('are the whole text with the answered lines replaced and nothing else, as the words stand', () => {
    held(ballFragment());
  });

  for (const [name, read, set] of WORDS) {
    it(`hold with ${name} the other way`, () => {
      const before = ballFragment();
      set(!read());
      const whole = ballFragment();
      held(whole);
      // A word that does not change the whole text changes no part of it either.
      if (whole === before) for (const part of PARTS) expect(partFragment(whole, part)).toBe(partFragment(before, part));
    });
  }

  it('hold with the trials of the ball\'s own picture, each alone and all three', () => {
    const none = { gold: 0, lamps: 0, fire: 0 };
    const seen = new Set<string>();
    for (const trials of [none, { ...none, gold: OWN_TRIALS.gold }, { ...none, lamps: OWN_TRIALS.lamps }, { ...none, fire: OWN_TRIALS.fire }, { ...OWN_TRIALS }]) {
      setOwnTrials(trials);
      const whole = ballFragment();
      held(whole);
      seen.add(whole);
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it('stop with a word that names the line where the whole text no longer holds one of them once', () => {
    const whole = ballFragment();
    expect(() => partFragment('void main() { gl_FragColor = vec4(1.0); }', 'glass')).toThrow(/0 times, not once/);
    expect(() => partFragment(`${whole}\n${GLASS}`, 'glass')).toThrow(/2 times, not once/);
    expect(() => partFragment(whole.replace(STEEL, 'bool steel = vWhat.x > 2.75;'), 'metal')).toThrow(/bool steel = vWhat\.x > 2\.5;.* 0 times, not once/);
    expect(() => partVertex('void main() { gl_Position = vec4(0.0); }', 'metal')).toThrow(/0 times, not once/);
  });

  it('put every corner that is not a part\'s own outside the picture, by one line more in the ball\'s vertex text', () => {
    const whole = ballVertex();
    expect(times(whole, PLACED)).toBe(1);
    expect(PART_CORNERS).toEqual(CORNERS);
    const made = BALL_PARTS.map((part) => partVertex(whole, part));
    BALL_PARTS.forEach((part, i) => {
      const rule = `  if (!(${CORNERS[part]})) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`;
      expect(made[i]).toBe(whole.replace(PLACED, () => `  gl_Position = projectionMatrix * viewMatrix * world;\n${rule}\n}`));
      const lines = made[i]!.split('\n');
      expect(lines.length).toBe(whole.split('\n').length + 1);
      expect(lines.filter((line) => line !== rule).join('\n')).toBe(whole);
    });
    expect(new Set(made).size).toBe(BALL_PARTS.length);
    // What the fragment text asks is what the vertex text hands it: a corner's material and its ball's finish.
    expect(times(whole, 'vWhat = vec3(mat > 0.5 && mat < 2.5 ? mat + 0.25 * plain : mat, c.w, b.w);')).toBe(1);
  });
});

describe('the part that draws a corner of a ball', () => {
  // A rule of the vertex text, and a question of the fragment text, worked in plain numbers.
  const rule = (text: string): ((mat: number, finish: number) => boolean) => {
    const f = new Function('mat', 'b', `return ${text};`) as (mat: number, b: { w: number }) => boolean;
    return (mat, finish) => f(mat, { w: Math.fround(finish) });
  };
  const asked = (line: string): ((mat: number, finish: number) => boolean) => {
    const found = /if \((.*)\) \{$/.exec(line);
    const f = new Function('vWhat', `return ${found![1]!};`) as (vWhat: { x: number; z: number }) => boolean;
    return (mat, finish) => f({ x: mat, z: Math.fround(finish) });
  };
  const colours: [number, number, number][] = [[0, 0, 0], [1, 1, 1], [0.6, 0.4, 0.1], [0.02, 0.02, 0.02], [0.8, 0.1, 0.1], [0.9, 0.85, 0.6], [0.05, 0.2, 0.6]];
  const numbers = new Set<number>([0, 1, 2, 3, 3.4]);
  for (const finish of BALL_FINISHES) for (const colour of colours) numbers.add(finishNumber({ colour, finish }));

  it('is exactly one for every material and every finish: the glass\'s by its finish, cap and loop\'s for the metal', () => {
    // Mercury's number runs on from 3; no finish's number reaches the next one's half.
    expect(Math.max(...numbers)).toBeLessThan(3.5);
    expect(numbers.size).toBeGreaterThan(5);
    for (const finish of numbers) {
      for (const mat of [0, 1, 1.25, 2, 2.25]) {
        const own = BALL_PARTS.filter((part) => rule(CORNERS[part])(mat, finish));
        expect(own, `material ${mat}, finish ${finish}`).toEqual([mat < 0.5 ? glassPartOf(finish) : 'metal']);
      }
      // The fragment text's own questions, in their order, name the same part for the glass.
      const byText: BallPart = asked(GLITTER)(0, finish) ? 'glitter' : asked(SATIN)(0, finish) ? 'satin' : asked(GLASS)(0, finish) ? 'glass' : 'metal';
      expect(byText, `finish ${finish}`).toBe(glassPartOf(finish));
      // And none of them takes a corner of the metal: what is left over where all three say no.
      for (const mat of [1, 1.25, 2, 2.25, 3]) expect([GLITTER, SATIN, GLASS].some((line) => asked(line)(mat, finish))).toBe(false);
    }
    expect(BALL_FINISHES.map((finish) => glassPartOf(finishNumber({ colour: [0.6, 0.4, 0.1], finish })))).toEqual(['glass', 'satin', 'glitter', 'glass']);
  });

  it('is handed its own run of the shape\'s triangles at every level: the glass\'s first, then the metal\'s', () => {
    for (const level of [0, 1, 2] as const) {
      const shape = ballShape(level);
      // No triangle has corners of the glass and of the metal.
      for (let t = 0; t < shape.index.length; t += 3) {
        const of = [0, 1, 2].map((k) => shape.mat[shape.index[t + k]!]! < 0.5);
        expect(of[1]).toBe(of[0]);
        expect(of[2]).toBe(of[0]);
      }
      const runs = runsOf(shape.mat, shape.index);
      expect(runs, `level ${level}`).not.toBeNull();
      const { glass, metal } = runs!;
      expect(glass.start).toBe(0);
      expect(glass.count % 3).toBe(0);
      expect(glass.count).toBeGreaterThan(0);
      expect(metal.start).toBe(glass.count);
      expect(metal.count).toBeGreaterThan(0);
      expect(glass.count + metal.count).toBe(shape.index.length);
      expect(shape.index.length).toBe(3 * shape.triangles);
      for (let i = 0; i < shape.index.length; i += 1) expect(shape.mat[shape.index[i]!]! < 0.5).toBe(i < glass.count);
    }
  });

  it('is handed the whole list where a shape does not list the glass first', () => {
    // The metal first, a triangle of both, and the glass again after the metal: no runs. Then the rule in the vertex text alone keeps each part to its own.
    expect(runsOf([0, 0, 0, 1, 1, 1], [3, 4, 5, 0, 1, 2])).toBeNull();
    expect(runsOf([0, 0, 1, 1, 1, 1], [0, 1, 2, 3, 4, 5])).toBeNull();
    expect(runsOf([0, 0, 0, 1, 1, 1], [0, 1, 2, 3, 4, 5, 0, 1, 2])).toBeNull();
    expect(runsOf([0, 0, 0, 1, 1, 1], [0, 1, 2, 3, 4, 5])).toEqual({ glass: { start: 0, count: 3 }, metal: { start: 3, count: 3 } });
    expect(runsOf([0, 0, 0], [0, 1, 2])).toEqual({ glass: { start: 0, count: 3 }, metal: { start: 3, count: 0 } });
  });
});

type Drawn = { batch: string; count: number; list: number[]; group: unknown; vertex: string; fragment: string; camera: THREE.Camera };
type Warmed = { batch: string; count: number; vertex: string; fragment: string };

/** A renderer that draws nothing and writes down every batch it is handed: by the warm-up's picture, and one by one. */
function renderer() {
  const drawn: Drawn[] = [];
  const warmed: Warmed[] = [];
  let target: unknown = null;
  const r = {
    info: { render: { calls: 0, triangles: 0 } },
    coordinateSystem: THREE.WebGLCoordinateSystem,
    getRenderTarget: () => target,
    setRenderTarget: (t: unknown) => { target = t; },
    getActiveCubeFace: () => 0,
    getActiveMipmapLevel: () => 0,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(960, 540),
    render: (scene: THREE.Scene) => {
      for (const o of scene.children) {
        const mesh = o as THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
        if (mesh.material?.uniforms?.tList) warmed.push({ batch: mesh.name, count: mesh.geometry.instanceCount, vertex: mesh.material.vertexShader, fragment: mesh.material.fragmentShader });
      }
    },
    renderBufferDirect: (camera: THREE.Camera, _scene: unknown, geometry: THREE.InstancedBufferGeometry, material: THREE.ShaderMaterial, mesh: THREE.Mesh, group: unknown) => {
      const list = (material.uniforms.tList!.value as THREE.DataTexture).image.data as Float32Array;
      drawn.push({ batch: mesh.name, count: geometry.instanceCount, list: Array.from(list.subarray(0, geometry.instanceCount)), group, vertex: material.vertexShader, fragment: material.fragmentShader, camera });
    },
  };
  return { r: r as unknown as THREE.WebGLRenderer, drawn, warmed };
}

const ball = (x: number, y: number, radius: number, seed: number, finish?: string): PlacedBall => ({
  centre: [x, y, 0], radius, capRadius: 0.011, plainCap: false, colour: [0.6, 0.4, 0.1], stem: null, seed, ...(finish ? { finish } : {}),
});

// Eight balls before the lens of a frame. Five stand near (the widest of them, the Mirror ball in the middle,
// takes a picture of its own), one at the middle level, one far, and one outside the picture. Every finish hangs
// among the near ones, Glitter twice.
const BALLS: PlacedBall[] = [
  ball(-0.16, 0.94, 0.042, 1, 'Glitter'),
  ball(0, 0.94, 0.047, 2),
  ball(0.16, 0.94, 0.042, 3, 'Satin'),
  ball(-0.16, 1.06, 0.042, 4, 'Mercury'),
  ball(0, 1.06, 0.042, 5, 'Glitter'),
  ball(0.16, 1.06, 0.02, 6, 'Satin'),
  ball(0.1, 1.0, 0.008, 7),
  ball(5, 1, 0.042, 8, 'Glitter'),
];

function stage() {
  const real = buildRealBalls(BALLS, { crown: null, pictureAt: [0, 1, 0], space: boxSpace('test', [-3, 0, -3], [3, 3, 3]) });
  const scene = new THREE.Scene();
  scene.add(real.group);
  scene.updateMatrixWorld(true);
  const own = new THREE.PerspectiveCamera(30, 16 / 9, 0.01, 30);
  own.position.set(0, 1, 0.5);
  own.lookAt(0, 1, 0);
  own.updateMatrixWorld(true);
  own.userData.frameOwn = true;
  // The floor's camera: the frame's own, turned over in the floor, from where every level would be another.
  const mirror = new THREE.PerspectiveCamera(30, 16 / 9, 0.01, 30);
  mirror.position.set(0.4, -1, 6);
  mirror.lookAt(0, 1, 0);
  mirror.updateMatrixWorld(true);
  mirror.userData.floorMirror = true;
  const drawer = real.group.children[0] as THREE.Mesh;
  const draw = (r: THREE.WebGLRenderer, camera: THREE.Camera): void => drawer.onBeforeRender(r, scene, camera, drawer.geometry, drawer.material as THREE.Material, null as never);
  return { real, own, mirror, draw };
}

/** The part a batch draws, by its name, and the level of its shape. */
function partOf(batch: string): { part: Part; level: 0 | 1 | 2 } {
  const level = /level ([012])/.exec(batch);
  const lv = (level ? Number(level[1]) : 0) as 0 | 1 | 2;
  if (batch.startsWith('ornament hook')) return { part: 'hook', level: lv };
  const part = BALL_PARTS.find((p) => batch.endsWith(`, ${PART_NAMES[p]}`));
  if (!part) throw new Error(`a batch of no part: ${batch}`);
  return { part, level: lv };
}

describe('the balls drawn in parts', () => {
  afterEach(() => {
    sampleShare.value = 0;
    disposePictures();
  });

  it('sends five programs and never the whole text: every batch carries its part\'s two texts', () => {
    const { real, own, draw } = stage();
    const { r, warmed, drawn } = renderer();
    real.setWhole(true);
    real.setTime(2);
    draw(r, own);
    const whole = ballFragment();
    const vertex = ballVertex();
    // The warm-up sends every batch once with no balls: four levels of a ball's four parts, and four of hooks.
    expect(warmed.length).toBe(20);
    expect(new Set(warmed.map((w) => w.batch)).size).toBe(20);
    expect(warmed.every((w) => w.count === 0)).toBe(true);
    for (const b of [...warmed, ...drawn]) {
      const { part } = partOf(b.batch);
      expect(b.fragment, b.batch).toBe(partFragment(whole, part));
      expect(b.fragment).not.toBe(whole);
      if (part === 'hook') {
        expect(b.vertex).not.toBe(vertex);
        expect(times(b.vertex, 'vWhat = vec3(3.0, c.w, b.w);')).toBe(1);
      } else expect(b.vertex, b.batch).toBe(partVertex(vertex, part));
    }
    // Five pairs of texts in all, so five programs: one for each part.
    const pairs = new Map<string, Part>();
    for (const w of warmed) pairs.set(`${w.vertex}\u0000${w.fragment}`, partOf(w.batch).part);
    expect([...pairs.values()].sort()).toEqual([...PARTS].sort());
    expect(new Set([...warmed, ...drawn].map((b) => `${b.vertex}\u0000${b.fragment}`)).size).toBe(5);
  });

  it('lists every ball in sight once with the part of its glass and once with cap and loop, each batch with its own run', () => {
    const { real, own, draw } = stage();
    const { r, drawn } = renderer();
    real.setWhole(true);
    real.setTime(2);
    draw(r, own);
    expect(real.stats.own).toBe(1);
    expect(real.stats.levels).toEqual([5, 1, 1]);
    expect(real.stats.out).toBe(1);
    expect(real.stats.draws).toBe(drawn.length);
    expect(Object.fromEntries(drawn.map((d) => [d.batch, d.list]))).toEqual({
      'glass balls level 0, Glitter glass': [0, 4],
      'glass balls level 0, Satin glass': [2],
      'glass balls level 0, Mirror and Mercury glass': [3],
      'glass balls level 0, cap and loop': [0, 2, 3, 4],
      'ornament hooks level 0': [0, 2, 3, 4],
      'glass ball with its own picture, Mirror and Mercury glass': [1],
      'glass ball with its own picture, cap and loop': [1],
      'ornament hook with its own picture': [1],
      'glass balls level 1, Satin glass': [5],
      'glass balls level 1, cap and loop': [5],
      'ornament hooks level 1': [5],
      'glass balls level 2, Mirror and Mercury glass': [6],
      'glass balls level 2, cap and loop': [6],
      'ornament hooks level 2': [6],
    });
    // No batch is drawn twice, none with no balls, and each says its own count of balls.
    expect(new Set(drawn.map((d) => d.batch)).size).toBe(drawn.length);
    for (const d of drawn) expect(d.count).toBe(d.list.length);
    // By the balls: each one in sight stands in one list of glass, the one its finish names, in one of cap and loop and in one of hooks.
    BALLS.forEach((b, i) => {
      const lists = drawn.filter((d) => d.list.includes(i)).map((d) => partOf(d.batch).part).sort();
      expect(lists, `ball ${i}`).toEqual(i === 7 ? [] : [glassPartOf(finishNumber(b)), 'hook', 'metal'].sort());
    });
    // Each part is handed its own triangles of the level's shape, and a hook the whole of its own.
    for (const d of drawn) {
      const { part, level } = partOf(d.batch);
      const runs = runsOf(ballShape(level).mat, ballShape(level).index)!;
      expect(d.group, d.batch).toEqual(part === 'hook' ? null : part === 'metal' ? runs.metal : runs.glass);
    }
  });

  it('hands the floor\'s second camera the same batches again: each with its own count, list, run and program', () => {
    const { real, own, mirror, draw } = stage();
    const { r, drawn } = renderer();
    real.setWhole(true);
    real.setTime(2);
    draw(r, own);
    const first = drawn.length;
    expect(first).toBe(14);
    // The ball with its own picture and four more stand at the near level: their batches share one shape.
    expect(real.stats.own).toBe(1);
    expect(real.stats.levels[0]).toBe(5);
    const stats = JSON.stringify(real.stats);
    draw(r, mirror);
    const told = (d: Drawn): Omit<Drawn, 'camera'> => ({ batch: d.batch, count: d.count, list: d.list, group: d.group, vertex: d.vertex, fragment: d.fragment });
    expect(drawn.slice(first).map(told)).toEqual(drawn.slice(0, first).map(told));
    for (const d of drawn.slice(0, first)) expect(d.camera).toBe(own);
    for (const d of drawn.slice(first)) expect(d.camera).toBe(mirror);
    // The near balls beside the one with its own picture are in the floor's draw with their own count, not the owner's one.
    const near = drawn.slice(first).find((d) => d.batch === 'glass balls level 0, cap and loop')!;
    expect(near.count).toBe(4);
    expect(drawn.slice(first).find((d) => d.batch === 'glass ball with its own picture, cap and loop')!.count).toBe(1);
    expect(JSON.stringify(real.stats)).toBe(stats);
  });
});
