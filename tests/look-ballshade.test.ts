// A shade from the balls on the needles behind them (decision (755)): the look word `ballshade`
// (lookSettings.fraser.ballShade), a trial word, off, outside the word all. Held here: the closed forms (the sky
// a ball hides falls with its radius over its distance, is whole outward and none inward, and ends
// at its reach; a light is hidden where its line passes the ball, soft at the rim, thrown so far and no farther);
// that the shoots' record without the word, and with the word and no ball hung, is today's to the byte and is not
// sent again; that a ball darkens only shoots near it, by no more than `most`; that taking the balls off gives the
// crown's own numbers back to the byte; that the tree hands the fir the dressing's own places, a drop as two
// spheres, in the dressing's order; and the one line lent in the scene, by its text.
// THE SECOND DRAWING (decision (758), points 2 and 6): the dark is laid on all the shoot's light, in the last number
// of its record (foot and tip in one), read apart in the vertex paint behind BALL_SHADE; and the balls stand on a
// grid, whose record is the same to the byte as asking every ball, on the page's own dressing and on another.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { placeBall } from '../src/world/ornaments/build';
import { setOrnamentLook } from '../src/world/ornaments/ornamentSettings';
import { ornamentWidth } from '../src/world/ornaments/standin';
import { familyOf } from '../src/app/design';
import { visitorsFirstView } from '../src/scenes/themes';
import { BALL_DARK_STEPS, BALL_DARK_TIP, ballDark, ballGrid, dropSpheres, lightPast, shadeShoots, skyPast, type BallSphere } from '../src/world/tree/ballShade';
import { buildTree, hungSpheres, hungTold } from '../src/world/tree/build';
import { buildFraserTwigs, type FraserTwigs } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';

const B = lookSettings.fraser.ballShade;
const BASE = ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const;

afterEach(() => {
  for (const word of [...BASE, 'ballshade'] as const) setLook(word, false);
  setOrnamentLook(null);
});

/** The shoots' record a fir draws with, and how often it was sent: read from the first make it draws. */
const recordOf = (built: FraserTwigs): THREE.DataTexture => (paintsOf(built)[0]!.uniforms.tTwigs!.value as THREE.DataTexture);
/** Every make the fir draws one frame with, in its order. */
const paintsOf = (built: FraserTwigs): THREE.ShaderMaterial[] => {
  const found: THREE.ShaderMaterial[] = [];
  const renderer = {
    info: { autoReset: false, render: { triangles: 0 } },
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(3840, 2160),
    getContextAttributes: () => ({ antialias: false }),
    render: () => undefined,
    renderBufferDirect: (_c: unknown, _s: unknown, _g: unknown, material: THREE.ShaderMaterial) => {
      found.push(material);
    },
  } as unknown as THREE.WebGLRenderer;
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60);
  camera.position.set(0, 1.2, 4.7);
  camera.lookAt(0, 1.15, 0);
  camera.updateMatrixWorld(true);
  built.mesh.updateMatrixWorld(true);
  built.mesh.onBeforeRender(renderer, new THREE.Scene(), camera, built.mesh.geometry, built.mesh.material as THREE.Material, null as never);
  expect(found.length).toBeGreaterThan(0);
  return found;
};
const fir = (words: readonly string[]) => {
  for (const word of [...BASE, ...words]) setLook(word as never, true);
  const tree = growTree('fraser', 7.5, config.seed);
  const built = buildFraserTwigs(tree, config.seed);
  return { tree, built, record: recordOf(built) };
};

describe('a shade from the balls on the needles, behind the word ballshade', () => {
  it('is a trial word that is off and stands outside the word all (decision (755), point 1)', () => {
    expect(LOOK_TRIALS).toContain('ballshade');
    expect(LOOK_KEPT).not.toContain('ballshade');
    expect(LOOK_WITH_ALL).not.toContain('ballshade');
    expect(lookOn('ballshade')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('ballshade')).toBe(false);
    lookFromAddress('?look=all,ballshade');
    expect(lookOn('ballshade')).toBe(true);
    lookFromAddress('');
    // The one number for the eye is `most`.
    // The second drawing (decision (758), point 6): `most` 1, and the fall by the radius over the distance itself.
    expect(B).toEqual({ most: 1, fall: 1, reach: 3, edge: [0.7, 1.6], throw: 6, up: 0.5, drop: 0.6 });
  });

  it('the sky a ball hides: whole where it touches outward and upward, less with the distance, none inward and none past its reach', () => {
    const r = 0.04;
    // A place a metre up, 0.5 m out along x: its light comes from (1, up, 0), made a unit.
    const l = Math.sqrt(1 + B.up * B.up);
    const way: [number, number, number] = [1 / l, B.up / l, 0];
    const at = (d: number, sign = 1): BallSphere => [0.5 + sign * way[0] * d, 1 + sign * way[1] * d, 0, r];
    expect(skyPast(0.5, 1, 0, at(r))).toBeCloseTo(1 - B.most, 12);
    // Inside the ball's round (a needle through the glass) is as at its skin.
    expect(skyPast(0.5, 1, 0, at(r / 2))).toBeCloseTo(1 - B.most, 12);
    expect(skyPast(0.5, 1, 0, at(1.5 * r))).toBeCloseTo(1 - B.most / 1.5 ** B.fall, 12);
    expect(skyPast(0.5, 1, 0, at(2 * r))).toBeCloseTo(1 - B.most / 2 ** B.fall, 12);
    // It never rises as the ball comes nearer, and is whole from the reach on.
    let before = 0;
    for (let d = r; d <= 3.2 * r; d += r / 16) {
      const now = skyPast(0.5, 1, 0, at(d));
      expect(now).toBeGreaterThanOrEqual(before - 1e-12);
      expect(now).toBeLessThanOrEqual(1);
      before = now;
    }
    expect(skyPast(0.5, 1, 0, at(B.reach * r))).toBe(1);
    expect(skyPast(0.5, 1, 0, at(B.reach * r * 0.999))).toBeGreaterThan(0.999);
    // A ball inward and downward of the place hides nothing of its sky; one level beside it, a quarter of the whole.
    expect(skyPast(0.5, 1, 0, at(r, -1))).toBeCloseTo(1, 12);
    expect(skyPast(0.5, 1, 0, [0.5, 1, r, r])).toBeCloseTo(1 - B.most / 4, 12);
    // No ball, no shade.
    expect(skyPast(0.5, 1, 0, [0.5, 1.02, 0, 0])).toBe(1);
  });

  it('a light a ball hides: where the light\'s line passes the ball, soft at its rim, thrown so far and no farther', () => {
    const r = 0.04;
    const light: [number, number, number] = [3, 1, 0];
    // The ball on the line, two radii before the place: hidden as much as a ball may hide.
    expect(lightPast(0, 1, 0, light, [2 * r, 1, 0, r])).toBeCloseTo(1 - B.most, 12);
    // Beside the line: whole within the first share of the radius, none past the second, between them between.
    expect(lightPast(0, 1, 0, light, [2 * r, 1 + B.edge[0] * r * 0.99, 0, r])).toBeCloseTo(1 - B.most, 12);
    const half = lightPast(0, 1, 0, light, [2 * r, 1 + ((B.edge[0] + B.edge[1]) / 2) * r, 0, r]);
    expect(half).toBeCloseTo(1 - B.most / 2, 9);
    expect(lightPast(0, 1, 0, light, [2 * r, 1 + B.edge[1] * r, 0, r])).toBe(1);
    // A ball behind the place, and one past the light, hide nothing.
    expect(lightPast(0, 1, 0, light, [-2 * r, 1, 0, r])).toBe(1);
    expect(lightPast(0, 1, 0, light, [3.5, 1, 0, r])).toBe(1);
    // The throw: whole to two thirds of it, none from its end on.
    expect(lightPast(0, 1, 0, light, [B.throw * r * 0.6, 1, 0, r])).toBeCloseTo(1 - B.most, 12);
    expect(lightPast(0, 1, 0, light, [B.throw * r, 1, 0, r])).toBe(1);
    const late = lightPast(0, 1, 0, light, [B.throw * r * 0.9, 1, 0, r]);
    expect(late).toBeGreaterThan(1 - B.most);
    expect(late).toBeLessThan(1);
  });

  it('a drop is two spheres: the lower as wide as the glass at its foot, the upper narrower under its top', () => {
    const [low, high] = dropSpheres([0.3, 1.2, -0.1], 0.06, 0.07);
    expect(low).toEqual([0.3, 1.2 - 0.06 + 0.035, -0.1, 0.035]);
    expect(high[3]).toBeCloseTo(0.035 * B.drop, 12);
    expect(high[1] + high[3]).toBeCloseTo(1.2 + 0.06, 12);
    expect(low[1] - low[3]).toBeCloseTo(1.2 - 0.06, 12);
  });

  it('without the word, and with the word and no ball hung, the shoots\' record is today\'s to the byte and is not sent again', () => {
    const plain = fir([]);
    const today = (plain.record.image.data as Float32Array).slice();
    const sent = plain.record.version;
    // Without the word the fir is told balls and does nothing.
    expect(plain.built.setBalls([[0.4, 1.2, 0, 0.04]])).toBeNull();
    expect(plain.record.image.data as Float32Array).toEqual(today);
    expect(plain.record.version).toBe(sent);
    plain.built.dispose();
    const worded = fir(['ballshade']);
    expect(worded.record.image.data as Float32Array).toEqual(today);
    const sentWorded = worded.record.version;
    expect(worded.built.setBalls([])).toEqual({ reached: 0, ms: 0 });
    expect(worded.record.image.data as Float32Array).toEqual(today);
    expect(worded.record.version).toBe(sentWorded);
    worded.built.dispose();
  }, 120000);

  it('a ball darkens the shoots near it alone, by no more than `most`, and taken off leaves the crown\'s own numbers, to the byte', () => {
    const { built, record } = fir(['ballshade']);
    const data = record.image.data as Float32Array;
    const bare = data.slice();
    const sent = record.version;
    // A ball set at the tip of a shoot that sees some sky, half way up the crown.
    const count = data.length / 16;
    let pick = -1;
    for (let i = 0; i < count && pick < 0; i += 1) if (data[i * 16 + 3]! > 0.1 && data[i * 16 + 1]! > 0.9 && data[i * 16 + 1]! < 1.3 && data[i * 16 + 13]! > 0.5) pick = i;
    expect(pick).toBeGreaterThanOrEqual(0);
    const p = pick * 16;
    const len = data[p + 3]!;
    const ball: BallSphere = [data[p]! + data[p + 4]! * len, data[p + 1]! + data[p + 5]! * len + 0.02, data[p + 2]! + data[p + 6]! * len, 0.04];
    const done = built.setBalls([ball]);
    expect(done).not.toBeNull();
    expect(done!.reached).toBeGreaterThan(0);
    expect(done!.reached).toBeLessThan(count / 20);
    expect(record.version).toBe(sent + 1);
    let changed = 0;
    for (let i = 0; i < count; i += 1) {
      const o = i * 16;
      let moved = false;
      for (let k = 0; k < 16; k += 1) {
        const was = bare[o + k]!;
        const now = data[o + k]!;
        if (k === 15) {
          // The dark on all the shoot's light: none before, and at the foot and at the tip no more than `most`.
          expect(was).toBe(0);
          const [foot, tip] = ballDark(now);
          expect(Math.min(foot, tip)).toBeGreaterThanOrEqual(0);
          expect(Math.max(foot, tip)).toBeLessThanOrEqual(B.most + 1e-6);
          if (now !== 0) moved = true;
        } else if (k < 8 || k > 11) expect(now).toBe(was);
        else {
          expect(now).toBeLessThanOrEqual(was);
          expect(now).toBeGreaterThanOrEqual(was * (1 - B.most) - 1e-6);
          if (now !== was) moved = true;
        }
      }
      if (moved) {
        changed += 1;
        // Only a shoot within the ball's widest act of its own middle is touched.
        const half = data[o + 3]! / 2;
        const far = Math.hypot(data[o]! + data[o + 4]! * half - ball[0], data[o + 1]! + data[o + 5]! * half - ball[1], data[o + 2]! + data[o + 6]! * half - ball[2]);
        expect(far).toBeLessThan(half + Math.max(B.reach, B.throw) * ball[3]);
      }
    }
    expect(changed).toBeGreaterThan(0);
    expect(changed).toBeLessThanOrEqual(done!.reached);
    // The picked shoot's tip lies under the ball: it is darker there than at its foot.
    expect(ballDark(data[p + 15]!)[1]).toBeGreaterThan(ballDark(data[p + 15]!)[0]);
    expect(ballDark(data[p + 15]!)[1]).toBeGreaterThan(0.2);
    // The balls taken off: the crown's own numbers, to the byte, sent once more.
    expect(built.setBalls([])!.reached).toBe(0);
    expect(data).toEqual(bare);
    expect(record.version).toBe(sent + 2);
    built.dispose();
  }, 120000);

  it('the rule itself: with no ball the record takes the crown\'s numbers as they are', () => {
    const twigs = new Float32Array(TWIG_FLOATS);
    twigs.set([0.5, 1, 0, 1, 0, 0, 0.2]);
    const bare = new Float32Array([0.9, 0.8, 0.7, 0.6, 0.5, 0.4]);
    const into = new Float32Array(16).fill(7);
    expect(shadeShoots(twigs, TWIG_FLOATS, bare, into, [[3, 1, 0]], [])).toBe(0);
    expect(Array.from(into.subarray(8, 14))).toEqual(Array.from(bare));
    expect(into[7]).toBe(7);
    expect(into[14]).toBe(7);
    expect(into[15]).toBe(0);
    // A ball over the shoot's tip: the tip's sky falls more than the foot's, and the lights it does not stand before stay.
    expect(shadeShoots(twigs, TWIG_FLOATS, bare, into, [[-3, 1, 0]], [[0.72, 1.05, 0, 0.04]])).toBe(1);
    const [foot, tip] = ballDark(into[15]!);
    expect(tip).toBeGreaterThan(foot);
    expect(tip).toBeLessThanOrEqual(B.most);
    // The shoot's own sky numbers stay the crown's: the dark is on all its light, not on its sky alone.
    expect([into[12], into[13]]).toEqual([bare[4], bare[5]]);
    expect(into[8]).toBe(bare[0]);
  });

  it('the dark of a shoot is one number: the foot in whole steps and the tip in the rest, read apart again', () => {
    expect([BALL_DARK_STEPS, BALL_DARK_TIP]).toEqual([255, 0.999]);
    expect(ballDark(0)).toEqual([0, 0]);
    for (const [foot, tip] of [[0, 0.4], [1, 1], [0.6, 0], [0.25, 0.75]] as const) {
      const packed = Math.fround(Math.floor(foot * BALL_DARK_STEPS) + tip * BALL_DARK_TIP);
      const [f, t] = ballDark(packed);
      expect(Math.abs(f - foot)).toBeLessThanOrEqual(1 / BALL_DARK_STEPS);
      expect(t).toBeCloseTo(tip, 4);
    }
    // The paint reads it so, behind the word's own define, which the crown's fir alone is given under the word.
    const text = readFileSync(new URL('../src/world/tree/fraser.ts', import.meta.url), 'utf8');
    expect(text).toContain('#ifdef BALL_SHADE\n');
    expect(text.match(/BALL_SHADE/g)).toHaveLength(2);
    expect(text).toContain('  sky.w = mix(floor(sky.w) / ${BALL_DARK_STEPS}.0, fract(sky.w) / ${BALL_DARK_TIP}, onTwig);\n#endif\n  vOpen = vec4(');
    expect(text).toContain("...(bareShade ? { BALL_SHADE: '' } : {})");
    expect(text).toContain("if (crown && shadow && !lightOf && lookOn('ballshade')) {");
    // The fragment's last line lays it on all the light, the bulbs' pool too.
    expect(text).toContain('gl_FragColor = vec4((light * shade * uLevel + pool) * (1.0 - vOpen.w), alpha);');
  });

  it('the fir\'s makes carry the define with the word and not without it', () => {
    const makesOf = (built: FraserTwigs): Record<string, unknown>[] => paintsOf(built).map((m) => m.defines ?? {});
    const plain = fir([]);
    const without = makesOf(plain.built);
    expect(without.length).toBeGreaterThan(0);
    expect(without.every((d) => !('BALL_SHADE' in d))).toBe(true);
    plain.built.dispose();
    const worded = fir(['ballshade']);
    const withWord = makesOf(worded.built);
    expect(withWord).toHaveLength(without.length);
    expect(withWord.every((d) => 'BALL_SHADE' in d)).toBe(true);
    worded.built.dispose();
  }, 120000);

  it('the grid: the record is the same to the byte as asking every ball, on the page\'s own 72 balls and on another dressing', () => {
    const { tree, built, record } = fir(['ballshade']);
    setOrnamentLook(true);
    const data = record.image.data as Float32Array;
    const count = data.length / 16;
    // The fir's own shoots and its crown's own shade numbers, out of its record.
    const twigs = new Float32Array(count * TWIG_FLOATS);
    const bare = new Float32Array(count * 6);
    for (let i = 0; i < count; i += 1) {
      const o = i * 16;
      twigs.set([data[o]!, data[o + 1]!, data[o + 2]!, data[o + 4]!, data[o + 5]!, data[o + 6]!, data[o + 3]!], i * TWIG_FLOATS);
      for (let k = 0; k < 6; k += 1) bare[i * 6 + k] = data[o + 8 + k]!;
    }
    const lights: [number, number, number][] = [[2.6, 2.4, 1.8], [-2.2, 1.9, 2.4], [0.4, 3.1, -1.6], [1.2, 0.5, 3]];
    const cat = config.catalogue;
    const page = visitorsFirstView(cat, config.defaults, config.seed);
    expect(page.ornaments).toHaveLength(72);
    expect([page.species, page.heightFt]).toEqual(['fraser', 7.5]);
    const pageBalls = hungSpheres(tree, page.ornaments.map((o) => ({ at: o.at, family: familyOf(o.design, cat), design: o.design, size: o.size, finish: o.finish })));
    expect(pageBalls.length).toBeGreaterThanOrEqual(72);
    // Another dressing: every third hang point, large drops and small balls by turns.
    const other = hungSpheres(
      tree,
      Array.from({ length: Math.floor(tree.hangCount / 3) }, (_, k) => (k % 2 === 0 ? { at: k * 3, family: 'shaped', design: 'Teardrop', size: 'Large', finish: 'Mirror' } : { at: k * 3, family: 'glass', design: 'Matte', size: 'Small', finish: 'Satin' })),
    );
    expect(other.length).toBeGreaterThan(pageBalls.length);
    for (const balls of [pageBalls, other, pageBalls.slice(0, 1)]) {
      const every = new Float32Array(data.length).fill(3);
      const grid = new Float32Array(data.length).fill(3);
      const reachedEvery = shadeShoots(twigs, TWIG_FLOATS, bare, every, lights, balls, 'every');
      const reachedGrid = shadeShoots(twigs, TWIG_FLOATS, bare, grid, lights, balls);
      expect(reachedEvery).toBeGreaterThan(0);
      expect(reachedGrid).toBe(reachedEvery);
      expect(Buffer.from(grid.buffer).equals(Buffer.from(every.buffer))).toBe(true);
      // The grid asks far fewer: no cell holds every ball once there are many, and each ball stands in a cell.
      let longest = 0;
      for (let i = 0; i < count; i += 1) longest = Math.max(longest, twigs[i * TWIG_FLOATS + 6]!);
      const g = ballGrid(balls, longest / 2, Math.max(B.reach, B.throw));
      let most = 0;
      for (let c = 0; c + 1 < g.start.length; c += 1) most = Math.max(most, g.start[c + 1]! - g.start[c]!);
      expect(g.balls.length).toBeGreaterThanOrEqual(balls.length);
      if (balls.length > 20) expect(most).toBeLessThan(balls.length / 2);
      for (let c = 0; c + 1 < g.start.length; c += 1) for (let k = g.start[c]! + 1; k < g.start[c + 1]!; k += 1) expect(g.balls[k]!).toBeGreaterThan(g.balls[k - 1]!);
    }
    // And the fir itself, told the page's balls, reaches shoots and gives its own numbers back when they are taken off.
    const before = data.slice();
    expect(built.setBalls(pageBalls)!.reached).toBeGreaterThan(1000);
    expect(built.setBalls([])!.reached).toBe(0);
    expect(data).toEqual(before);
    built.dispose();
  }, 240000);

  it('the tree hands the fir the dressing\'s own places, a drop as two spheres, in the dressing\'s order', () => {
    for (const word of BASE) setLook(word, true);
    setOrnamentLook(true);
    const tree = growTree('fraser', 7.5, config.seed);
    const asks = [
      { at: 11, family: 'shaped', design: 'Teardrop', size: 'Large', finish: 'Mirror' },
      { at: 41, family: 'glass', design: 'Matte', size: 'Large', finish: 'Satin' },
      { at: 83, family: 'nothing-real', design: 'Matte', size: 'Medium', finish: 'Satin' },
      { at: tree.hangCount, family: 'glass', design: 'Matte', size: 'Medium', finish: 'Satin' },
    ];
    const spheres = hungSpheres(tree, asks);
    expect(spheres).toHaveLength(3);
    const drop = placeBall(tree, { ...asks[0]!, colour: '#000000' });
    expect(drop.drop).toBe(true);
    expect(spheres.slice(0, 2)).toEqual(dropSpheres(drop.centre, drop.radius, ornamentWidth('Large')));
    const ball = placeBall(tree, { ...asks[1]!, colour: '#000000' });
    expect(spheres[2]).toEqual([ball.centre[0], ball.centre[1], ball.centre[2], ball.radius]);
    // Asked again, the same; with the real ornaments off, none.
    expect(hungSpheres(tree, asks)).toEqual(spheres);
    setOrnamentLook(false);
    expect(hungSpheres(tree, asks)).toEqual([]);
  }, 120000);

  it('the tree does nothing and asks nothing of the dressing without the word', () => {
    for (const word of BASE) setLook(word, true);
    setOrnamentLook(true);
    const tree = growTree('fraser', 7.5, config.seed);
    const built = buildTree(tree);
    expect(built.setHung([{ at: 41, family: 'glass', design: 'Matte', size: 'Large', finish: 'Satin' }])).toBeNull();
    built.dispose();
    setLook('ballshade', true);
    const worded = buildTree(tree);
    const done = worded.setHung([{ at: 41, family: 'glass', design: 'Matte', size: 'Large', finish: 'Satin' }]);
    expect(done).not.toBeNull();
    expect(done!.reached).toBeGreaterThan(0);
    expect(worded.setHung([])!.reached).toBe(0);
    worded.dispose();
  }, 120000);

  it('a list of the same balls is not reckoned again; another ball, a ball more or fewer, and the word off between, are (decision (782), point 1)', () => {
    for (const word of BASE) setLook(word, true);
    setLook('ballshade', true);
    setOrnamentLook(true);
    const tree = growTree('fraser', 7.5, config.seed);
    const built = buildTree(tree);
    const ball = { at: 41, family: 'glass', design: 'Matte', size: 'Large', finish: 'Satin' } as const;
    const other = { ...ball, at: 77 };
    const from = hungTold.reckoned;
    const first = built.setHung([ball, other])!;
    expect(first.reached).toBeGreaterThan(0);
    expect(hungTold.reckoned).toBe(from + 1);
    // A new list of the same balls, as the scene tells one each frame while a change plays: the last answer, no work.
    for (let frame = 0; frame < 5; frame += 1) expect(built.setHung([{ ...ball }, { ...other }])).toEqual({ reached: first.reached, ms: 0 });
    expect(hungTold.reckoned).toBe(from + 1);
    // A ball fewer, a ball on another hang point, another size: each is reckoned, once.
    expect(built.setHung([ball])!.reached).toBeLessThan(first.reached);
    expect(built.setHung([ball])!.ms).toBe(0);
    built.setHung([{ ...ball, at: 42 }]);
    built.setHung([{ ...ball, at: 42, size: 'Small' }]);
    expect(hungTold.reckoned).toBe(from + 4);
    // The first list again: reckoned again, and the same answer as at first.
    expect(built.setHung([ball, other])!.reached).toBe(first.reached);
    expect(hungTold.reckoned).toBe(from + 5);
    // The word off and on again: the list is reckoned anew.
    setLook('ballshade', false);
    expect(built.setHung([ball, other])).toBeNull();
    setLook('ballshade', true);
    expect(built.setHung([ball, other])!.reached).toBe(first.reached);
    expect(hungTold.reckoned).toBe(from + 6);
    built.dispose();
  }, 120000);

  it('the one line lent in the scene, where the dressing changes (decision (755), point 2), by its text', () => {
    const scene = readFileSync(new URL('../src/scenes/blockout.ts', import.meta.url), 'utf8');
    const line = 'treeMesh?.setHung(list.map((o) => ({ at: o.at, family: familyOf(o.design, cat), design: o.design, size: o.size, finish: o.finish })));';
    expect(scene.split(line)).toHaveLength(2);
    expect(scene).toContain(`      hung = list;\n      hungOn = treeKey;\n      ${line}`);
    expect(scene.match(/setHung/g)).toHaveLength(1);
  });
});
