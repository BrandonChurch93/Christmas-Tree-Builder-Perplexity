// The real glass balls (src/world/ornaments): what the second step of the unit holds to.
// No picture is drawn here: the tests read the rules the drawing is built from.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { setLook } from '../src/core/lookSettings';
import { bulbAt } from '../src/world/lights/strand';
import { growTree, hangPoint } from '../src/world/tree/grow';
import { BULB_POOL_GLSL } from '../src/world/lights/pool';
import * as THREE from 'three';
import { ageSeedOf, BALL_FINISHES, ballFragment, ballRows, buildRealBalls, bulbsFor, finishCode, finishNumber, hookOf, isQuilted, isRibbed, lacquerOf, ownFacesFor, pictureBytes, SHAPE_DROP, thinOf, type PlacedBall, type ToldBulb } from '../src/world/ornaments/balls';
import { ballShape, hookShape, MAT_SHEET, MAT_WIRE, slitTop } from '../src/world/ornaments/ballShape';
import { buildOrnaments, drawnCentre, isReal, placeBall } from '../src/world/ornaments/build';
import { boxSpace } from '../src/world/ornaments/roomSpace';
import { hookGlintFromAddress, ornamentSettings, ringRound, setBallGleamLook, setFlakeHueLook, setHookGlintLook, setOrnamentLook, setRingRoundLook } from '../src/world/ornaments/ornamentSettings';
import { ORNAMENT_HOOK, ORNAMENT_WIDTH, ornamentCentre, ornamentWidth } from '../src/world/ornaments/standin';
import { themeKinds } from '../src/scenes/themes';
import { fillTree } from '../src/scenes/placing';
import { aroundFor } from '../src/scenes/trees';
import { designFromTheme, familyOf, themeOrnamentCount } from '../src/app/design';

const cat = config.catalogue as never;

// The balls' gleam (decision (367), point 4) has its own word and its own file, tests/world-ball-gleam.test.ts.
// This file holds the drawing as it stands with that word off: the rules it reads are the ones before the gleam.
// So with the pale glitter's word (decision (367), point 6), whose file is tests/world-flake-hue.test.ts.
beforeAll(() => { setBallGleamLook(false); setFlakeHueLook(false); });
afterAll(() => { setBallGleamLook(null); setFlakeHueLook(null); });

/** The first view's design on a Fraser fir of this height, as the page settles it, with its tree and its strand. */
/**
 * The first theme's count and the fair share of one of its kinds (decision (301): the count and the sizes are read
 * from the design, not written in a test). The kinds take turns over the tree, so each hangs the whole share of
 * the count or one more.
 */
const themeCount = (): number => themeOrnamentCount(config.defaults.theme, cat);
const fair = (n: number): boolean => {
  const each = themeCount() / themeKinds(config.defaults.theme, config.defaults as never).length;
  return n === Math.floor(each) || n === Math.ceil(each);
};
function firstDesign(feet: number) {
  const theme = config.defaults.theme;
  const base = { ...designFromTheme(theme, cat, config.defaults as never), species: 'fraser', heightFt: feet };
  const tree = growTree('fraser', feet, config.seed);
  const around = aroundFor(base as never, config.seed);
  const kinds = themeKinds(theme, config.defaults as never);
  const ornaments = fillTree(tree, around, cat, [], kinds, themeOrnamentCount(theme, cat), config.seed);
  const asks = ornaments.map((o) => ({ ...o, family: familyOf(o.design, cat), colour: '#b08d3c' }));
  const real = asks.filter((o) => isReal(o as never));
  const balls = real.map((o) => placeBall(tree, o as never));
  const bulbs: ToldBulb[] = [];
  for (let i = 0; around.strand && i < around.strand.count; i += 1) {
    const b = bulbAt(around.strand, i);
    bulbs.push({ mesh: 0, i, x: b.x, y: b.y, z: b.z, half: 0.006 });
  }
  return { tree, balls, bulbs, asks: real, all: asks };
}

describe('the real glass balls', () => {
  beforeAll(() => setLook('fraser', true));
  afterAll(() => setLook('fraser', false));

  it('tells no ball of more than 8 bulbs and of none past half a metre', () => {
    // The unit's two bounds, as ruled: 8 bulbs a ball at most, none farther than 0.5 m from its middle.
    expect(ornamentSettings.lights.most).toBe(8);
    expect(ornamentSettings.lights.reach).toBe(0.5);
    for (const feet of [6, 7.5]) {
      const { balls, bulbs } = firstDesign(feet);
      expect(balls.length).toBeGreaterThan(0);
      expect(bulbs.length).toBeGreaterThan(0);
      let widest = 0;
      let most = 0;
      for (const ball of balls) {
        const told = bulbsFor(ball.centre, ball.radius, bulbs);
        // Counted here by hand: every bulb of the strand within the reach and outside the glass.
        const far = (l: ToldBulb): number => Math.hypot(l.x - ball.centre[0], l.y - ball.centre[1], l.z - ball.centre[2]);
        const within = bulbs.filter((l) => far(l) <= 0.5 && far(l) > ball.radius).map(far).sort((a, b) => a - b);
        expect(told.length).toBe(Math.min(8, within.length));
        told.forEach((q, j) => {
          expect(q.far).toBeLessThanOrEqual(0.5);
          expect(q.far).toBeGreaterThan(ball.radius);
          // The nearest first: the j-th told is the j-th nearest of them all.
          expect(q.far).toBeCloseTo(within[j]!, 9);
        });
        widest = Math.max(widest, within.length);
        most = Math.max(most, told.length);
      }
      // The bound bites on this tree: some ball has more than 8 bulbs within reach and is told of 8.
      expect(widest).toBeGreaterThan(8);
      expect(most).toBe(8);
    }
  }, 120_000);

  it('takes the nearest 8 of a row of bulbs and leaves out one inside the glass and one past the reach', () => {
    // A ball 6 cm across at the middle; bulbs along x at 0.02 m (inside the glass), then every 0.05 m from 0.05 to
    // 0.50 (ten of them), and one at 0.51. Told: the eight at 0.05 to 0.40, nearest first.
    const row: ToldBulb[] = [0.51, 0.02, 0.5, 0.45, 0.4, 0.35, 0.3, 0.25, 0.2, 0.15, 0.1, 0.05].map((x, i) => ({ mesh: 0, i, x, y: 0, z: 0, half: 0.006 }));
    const told = bulbsFor([0, 0, 0], 0.03, row);
    expect(told.map((q) => q.l.x)).toEqual([0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4]);
    // With the three farthest of those gone, the two at 0.45 and 0.50 are told and the one at 0.51 still is not.
    const fewer = bulbsFor([0, 0, 0], 0.03, row.filter((l) => l.x < 0.3 || l.x > 0.42));
    expect(fewer.map((q) => q.l.x)).toEqual([0.05, 0.1, 0.15, 0.2, 0.25, 0.45, 0.5]);
  });

  it('lays the pits, the mottling and the dust by the ball\'s own hang point, with no clock and no chance', () => {
    // The same design on the same tree, made twice from nothing: each ball gets the same number both times.
    const [a, b] = [firstDesign(6), firstDesign(6)];
    expect(a.balls.length).toBe(b.balls.length);
    a.balls.forEach((ball, i) => {
      expect(ball.seed).toBe(b.balls[i]!.seed);
      expect(ageSeedOf(ball)).toBe(ageSeedOf(b.balls[i]!));
      expect(ball.centre).toEqual(b.balls[i]!.centre);
    });
    // The number is the hang point's alone: 362 gives 362 x 0.37 = 133.94; 1000 gives (1000 - 997) x 0.37 = 1.11.
    expect(ageSeedOf({ seed: 362 })).toBeCloseTo(133.94, 9);
    expect(ageSeedOf({ seed: 1000 })).toBeCloseTo(1.11, 9);
    // Two balls of one design do not wear the same marks.
    const seeds = new Set(a.balls.map((ball) => ageSeedOf(ball)));
    expect(seeds.size).toBe(a.balls.length);
    // The glass's drawing is handed these and nothing else from outside: no time is among them. The strand's pool
    // (row 95) brings its own, by its own names, which cap and wire read: they are the look unit's and are told apart.
    // uCapCure is the standing cap's (decision (759), point 2): the crown's dark and the grey of its wire.
    // uCapFar, uCapMetal and uCapRound are the cap as metal's, on without being named (decision (1000), point 4): 94
    // names where 91 stood.
    // uPitNear, uPitNearCore and uPitNearKeeps are the near pits', on without being named (the word nearpits): 97
    // names where those 94 stood.
    const text = ballFragment();
    const named = (glsl: string): string[] => [...glsl.matchAll(/^uniform\s+\w+\s+(\w+);/gm)].map((m) => m[1]!).sort();
    const pool = named(BULB_POOL_GLSL);
    expect(pool.length).toBeGreaterThan(0);
    expect(named(text).filter((name) => !pool.includes(name))).toEqual([
      'tLights', 'tRoom', 'uBoxMax', 'uBoxMin', 'uBrass', 'uBrassIs', 'uCapCure', 'uCapFar', 'uCapMetal', 'uCapRound', 'uCone', 'uCrown', 'uCup', 'uCupIs', 'uDull', 'uDust', 'uDustAt', 'uFromBox', 'uGlass', 'uGlitter', 'uGlitterDrift', 'uGlitterHue', 'uGlitterIs', 'uGlitterLoose', 'uGlitterOf', 'uGlitterRim',
      'uHair', 'uHairIs', 'uHookGlint', 'uHookLine', 'uLights', 'uLods', 'uLoopKeeps', 'uMatte', 'uMottle', 'uOldBare', 'uOldBareIs', 'uOldCells', 'uOldChips', 'uOldDeep', 'uOldEdge', 'uOldFleck', 'uOldGone', 'uOldGrain', 'uOldIsles', 'uOldLeft', 'uOldLesser', 'uOldMilk', 'uOldPitShare', 'uOldPits', 'uOldRagged', 'uOldRim', 'uOldShare', 'uOldSilver', 'uOldSize', 'uOldTarnish', 'uOldTears', 'uOldThin', 'uOldWall', 'uOldWarm', 'uOldWorn', 'uOwn', 'uPitCore', 'uPitFar', 'uPitFields', 'uPitForm', 'uPitKeeps', 'uPitLaw', 'uPitLay', 'uPitNear', 'uPitNearCore', 'uPitNearKeeps', 'uPitPale', 'uPitRag', 'uPits', 'uPoolMetal', 'uPress', 'uQuilt', 'uQuiltFine', 'uRibs', 'uRibsEnds', 'uRim', 'uSatin', 'uSatinIs', 'uScratch', 'uScratchIs', 'uScuff', 'uScuffIs', 'uSteel', 'uSteelIs', 'uTabs', 'uTabsIs', 'uTakenAt', 'uThin', 'uToBox', 'uToTree', 'uWave',
    ]);
    // The hook's glint is on without being named (decision (947), point 2) and hands in two of these 97 (94 before
    // the near pits, 91 before the cap as metal). Taken off by its word, what is handed in is 95 (92 before the near
    // pits, 89 before the cap as metal).
    setHookGlintLook(hookGlintFromAddress('?look=all,-hookglint'));
    const before = named(ballFragment()).filter((name) => !pool.includes(name));
    setHookGlintLook(null);
    expect(named(text).filter((name) => !pool.includes(name)).length).toBe(97);
    expect(before.length).toBe(95);
    expect(before).toEqual(named(text).filter((name) => !pool.includes(name) && name !== 'uHookGlint' && name !== 'uHookLine'));
    // Each line that lays a pit, a cloud of mottling, a speck or a hair reads the ball's own field place (b, vField,
    // lay) and its own number (vWhat.y as it comes for a soft cloud; own, the whole number taken back out of it, for
    // the seed of a hash): never the place in the room, the lens or a frame's number.
    const laid = text.split('\n').filter((line) => /(speck|cloud|dustSpecks|dustHairs)\(/.test(line) && !/^(float|vec3) \w+\(/.test(line.trim()) && !line.trim().startsWith('//'));
    // Thirty-one such lines: where the glitter's flakes are fewer and the two that say how its drifts tilt them, the mottling, where the fields of a new mirror's pits lie and the two clouds that rag a pit's outline, the pits of the old silvering, the dust of the shoulder, the
    // pebbling of the crown's pressed tabs, the dark patches of the brass, the scuffed patch of the plain cup, the dust of the cap's top; and seventeen of the old
    // silvering (the finish Mercury): where its spots are many and where its large ones stand, the two clouds that
    // make the wider spots ragged, its spots at three widths, its chips; and of its worn lacquer the clouds that
    // tear the edge, the cloud of the lesser patches, where the flecks cluster, the flecks at two widths, the flakes
    // off the edge, the islands of lacquer left in it and the flakes left along its edge, the grain of the tarnish
    // and its slow blotches.
    expect(laid.length).toBe(31);
    for (const line of laid) {
      if (/hash3\(/.test(line)) continue;
      expect(line).toMatch(/vWhat\.y|\bown\b/);
      expect(line).not.toMatch(/vWorld|cameraPosition|gl_FragCoord|uTakenAt/);
    }
    // With its share at 0 the dust is not drawn at all: both of its rules hand back nothing before they ask the grid.
    for (const rule of ['dustSpecks', 'dustHairs']) {
      const body = text.slice(text.indexOf(`float ${rule}(`));
      expect(body.slice(body.indexOf('{') + 1).trim().startsWith('if (share <= 0.0) return 0.0;')).toBe(true);
    }
    // And the unit's own files ask no clock and no chance of the machine.
    for (const file of ['balls.ts', 'ballShape.ts', 'build.ts', 'ornamentSettings.ts']) {
      const source = readFileSync(new URL(`../src/world/ornaments/${file}`, import.meta.url), 'utf8');
      expect(source).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date\(/);
    }
  }, 120_000);

  it("gives gold glass a lacquer of its own hue and leaves the catalogue's gold, the power and every other colour as they were", () => {
    const L = ornamentSettings.mirror.lacquer;
    expect(L.power).toBe(0.6);
    expect(L.gain).toBe(0.95);
    const colours = new Map((config.catalogue.colours as unknown as [string, string][]).map(([name, hex]) => [name, hex] as const));
    // The catalogue's gold is not changed: the hue is the lacquer's, named by that colour.
    expect(colours.get('Gold')).toBe('#C9A24B');
    expect(L.hues.map((h) => h.of)).toEqual(['#C9A24B']);
    const linear = (hex: string): [number, number, number] => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
    // Gold glass: the mirror keeps 0.95, 0.55, 0.15 (step B).
    const gold = lacquerOf(linear(colours.get('Gold')!));
    for (const [i, want] of [0.95, 0.55, 0.15].entries()) expect(gold[i]!).toBeCloseTo(want, 3);
    // Every other colour of the catalogue: its own hue through the power, as before.
    for (const [name, hex] of colours) {
      if (name === 'Gold') continue;
      const c = linear(hex);
      const most = Math.max(c[0], c[1], c[2]);
      const kept = lacquerOf(c);
      for (let i = 0; i < 3; i += 1) expect(kept[i]!, name).toBeCloseTo(0.95 * (c[i]! / most) ** 0.6, 6);
    }
    // A colour a hair off the catalogue's gold is not gold glass: its own hue.
    const near = linear('#C9A24C');
    expect(lacquerOf(near)[2]).toBeGreaterThan(0.2);
  });

  it('draws the satin finish by its own rule: a wide gleam of the room in the lacquer\'s colour, from the ball\'s own number', () => {
    // The built row holds the finishes; each has the number the drawing reads, and one that is not built has none.
    expect(ornamentSettings.built[0]!.finishes).toEqual(['Mirror', 'Satin', 'Glitter', 'Mercury']);
    expect([...BALL_FINISHES]).toEqual(['Mirror', 'Satin', 'Glitter', 'Mercury']);
    expect(finishCode(undefined)).toBe(0);
    expect(finishCode('Mirror')).toBe(0);
    expect(finishCode('Satin')).toBe(1);
    expect(() => finishCode('Crackle')).toThrow(/no Crackle finish yet/);
    expect(isReal({ family: 'glass', finish: 'Satin' })).toBe(true);
    expect(isReal({ family: 'glass', finish: 'Crackle' })).toBe(false);
    expect(isReal({ family: 'shaped', finish: 'Satin' })).toBe(false);

    // The satin lacquer: the same hue as the mirror's (gold glass its amber), by the satin's own power and weight.
    const S = ornamentSettings.satin;
    const linear = (hex: string): [number, number, number] => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
    const hue = ornamentSettings.mirror.lacquer.hues[0]!.hue;
    const gold = lacquerOf(linear('#C9A24B'), 'Satin');
    for (let i = 0; i < 3; i += 1) expect(gold[i]!).toBeCloseTo(S.lacquer.gain * hue[i]! ** S.lacquer.power, 6);
    const red = linear('#B3121E');
    const most = Math.max(...red);
    const kept = lacquerOf(red, 'Satin');
    for (let i = 0; i < 3; i += 1) expect(kept[i]!).toBeCloseTo(S.lacquer.gain * (red[i]! / most) ** S.lacquer.power, 6);
    // The mirror's lacquer is the one it was, named or not.
    expect(lacquerOf(red, 'Mirror')).toEqual(lacquerOf(red));

    // Each ball's row of numbers carries its finish beside its lacquer: 0 the mirror, 1 the satin.
    const ball = (x: number, finish?: string): PlacedBall => ({ centre: [x, 1, 0], radius: 0.0335, capRadius: 0.011, plainCap: false, colour: red, stem: null, seed: 5, ...(finish ? { finish } : {}) });
    const rows = ballRows([ball(-0.2), ball(0, 'Satin'), ball(0.2, 'Mirror')]);
    expect(rows.length).toBe(3 * 24);
    const row = (i: number): number[] => Array.from(rows.slice(i * 24 + 4, i * 24 + 8));
    expect(row(0)[3]).toBe(0);
    expect(row(1)[3]).toBe(1);
    expect(row(2)[3]).toBe(0);
    for (let i = 0; i < 3; i += 1) {
      expect(row(0)[i]!).toBeCloseTo(lacquerOf(red)[i]!, 6);
      expect(row(1)[i]!).toBeCloseTo(kept[i]!, 6);
    }
    // A ball of a finish that is not built is never drawn as another one.
    expect(() => ballRows([ball(0, 'Crackle')])).toThrow(/no Crackle finish yet/);
    expect(() => buildRealBalls([ball(0, 'Crackle')], { crown: null, pictureAt: [0, 1, 0], space: boxSpace('test', [-3, 0, -3], [3, 3, 3]) })).toThrow(/no Crackle finish yet/);

    // The drawing: the satin's lines stand before the mirror's and read the ball's finish; they lay no pit, no
    // mottling and no dust (the mirror's age is the mirror's), and ask no clock: the gleam is the room's and the
    // bulbs', read about the mirrored line.
    const text = ballFragment();
    const from = text.indexOf('} else if (vWhat.x < 0.5 && vWhat.z > 0.5 && vWhat.z < 1.5) {');
    const to = text.indexOf('} else if (vWhat.x < 0.5) {');
    expect(from).toBeGreaterThan(0);
    expect(to).toBeGreaterThan(from);
    const satin = text.slice(from, to);
    // The wide gleam is one rule for the satin and the glitter; the satin hands it its own width and its own copy.
    expect(satin).toContain('wideRoom(vWorld, way, uSatinIs.x, uLods - uSatinIs.y) + wideBulbs(way, uSatinIs.x)');
    expect(satin).not.toMatch(/speck|cloud|dust|uTakenAt|gl_FragCoord|uWave/);
    // The gleam is thirteen reads of the picture: the mirrored line and two rings of six, their weights a bell's
    // (exp(-0.32) and exp(-1.28)), handed back whole: a room of one light gives that light.
    const rule = text.slice(text.indexOf('vec3 wideRoom('), text.indexOf('vec3 wideBulbs('));
    expect((rule.match(/room\(from,/g) ?? []).length).toBe(3);
    expect(rule).toMatch(/for \(int i = 0; i < 6; i \+= 1\)/);
    expect(Math.exp(-0.32)).toBeCloseTo(0.7261, 4);
    expect(Math.exp(-1.28)).toBeCloseTo(0.2780, 4);
    expect(1 + 6 * 0.7261 + 6 * 0.2780).toBeCloseTo(7.0246, 4);
    // What it gives back of the light is no more than it is handed: the lacquer's share and the white's together.
    expect(S.lacquer.gain * (S.gleam + S.soft) + S.white[0]).toBeLessThanOrEqual(1);
    expect(S.wide).toBeGreaterThan(0.1);
    expect(S.wide).toBeLessThan(0.3);
  });

  it('draws the finish Mercury as the mirror with its age laid over it: a rule on the glass, from the ball\'s own number', () => {
    const Q = ornamentSettings.mercury;
    expect(finishCode('Mercury')).toBe(3);
    // Its lacquer is its own line of the settings, from the mirror's hues: gold glass keeps its amber.
    const linear = (hex: string): [number, number, number] => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
    const hue = ornamentSettings.mirror.lacquer.hues[0]!.hue;
    const gold = lacquerOf(linear('#C9A24B'), 'Mercury');
    for (let i = 0; i < 3; i += 1) expect(gold[i]!).toBeCloseTo(Q.lacquer.gain * hue[i]! ** Q.lacquer.power, 6);
    const ball: PlacedBall = { centre: [0, 1, 0], radius: 0.0335, capRadius: 0.011, plainCap: false, colour: linear('#B3121E'), stem: null, seed: 5, finish: 'Mercury' };
    // The number the drawing reads for it is the finish's whole 3 and, past the whole, how thick its lacquer lies:
    // the red is deep, so its number runs the whole span past 3, and stays under the half the finishes are told by.
    expect(Array.from(ballRows([ball]).slice(4, 8))[3]).toBeCloseTo(3.4, 6);
    expect(Array.from(ballRows([{ ...ball, colour: linear('#C9A24B') }]).slice(4, 8))[3]).toBe(3);
    // The drawing: neither the glitter's lines nor the satin's take it; the mirror's do, and lay its age only on it.
    const text = ballFragment();
    expect(text).toContain('if (vWhat.x < 0.5 && vWhat.z > 1.5 && vWhat.z < 2.5) {');
    expect(text).toContain('} else if (vWhat.x < 0.5 && vWhat.z > 0.5 && vWhat.z < 1.5) {');
    const from = text.indexOf('bool old = vWhat.z > 2.5;');
    const to = text.indexOf('// The dust lies on the ball\'s upper side');
    expect(from).toBeGreaterThan(0);
    expect(to).toBeGreaterThan(from);
    const old = text.slice(from, to);
    // A mirror ball reads none of it: every line of the old silvering stands behind the finish's own word.
    expect(old).toContain('vec3 dim = old ? room(vWorld, way, uOldMilk.y) : seen;');
    expect(old).toContain('if (old) seen = mix(seen, dim, uOldMilk.x);');
    expect(old).toContain('vec3 rimIs = old ? uOldRim : uRim;');
    expect(old).toContain('vec3 thin = old ? uOldWorn : uMottle;');
    // The old silvering's pits are its own, as they were drawn when its looks were approved (the lead's decision
    // 204): the share of cells that hold one, a pit's size and what it keeps. Its line reads the mirror's cells and
    // none of the mirror's share or size, so a change to a new mirror's pits moves no ball of the finish Mercury.
    expect(ornamentSettings.mercury.pits.share).toBe(0.8);
    expect(ornamentSettings.mercury.pits.size).toBe(0.34);
    expect(ornamentSettings.mercury.pits.keeps).toEqual([0.42, 0.27, 0.13]);
    const oldPit = old.split('\n').filter((line) => /pit = pitFine \* speck\(/.test(line));
    expect(oldPit).toEqual(['      pit = pitFine * speck(bp * uPits.x, uOldPitShare * smoothstep(0.3, 0.75, cloud(b * 2.5 + vWhat.y * 0.7)), uOldPits.w, own);']);
    expect(oldPit[0]).not.toMatch(/uPits\.[yz]/);
    // A new mirror's pit keeps the near pits' colour where it stands broad (the word nearpits, on without being named); the old silvering's pits keep their own.
    expect(old).toContain('mix(vec3(1.0), old ? uOldPits.rgb : mix(uPitKeeps, uPitNearKeeps, 1.0 - smoothstep(uPitNear.x, uPitNear.y, pitStep)), pit)');
    const aged = old.slice(old.indexOf('if (old) {'));
    for (const name of ['uOldMilk.z', 'uOldCells', 'uOldShare', 'uOldSize', 'uOldGone', 'uOldChips', 'uOldDeep.z', 'uOldWall', 'uOldEdge']) expect(aged, name).toContain(name);
    // A light lacquer lies thin and a deep one thick, by the lacquer's own brightness: one rule for O2's gold and
    // O3's red. The veil is the lacquer's own colour, and a deep lacquer has little of it.
    // The turn reads how deep the asked colour is, not its hue alone: the number of the ball's finish carries it.
    expect(old).toContain('float light = smoothstep(uOldThin.x, uOldThin.y, dot(vLacquer, vec3(0.2126, 0.7152, 0.0722))) * clamp(1.0 - (vWhat.z - 3.0) / 0.4, 0.0, 1.0);');
    expect(old).toContain('vec3 lac = old ? mix(pow(vLacquer, vec3(uOldDeep.x)) * uOldDeep.y, mix(vLacquer, vec3(1.0), uOldThin.z), light) : vLacquer;');
    expect(aged).toContain('col += soft * vLacquer * uOldMilk.z * mix(uOldDeep.z, 1.0, light);');
    // The wall of clear glass is laid last of the age, over spots and chips: outside the silvering there is none.
    expect(aged.indexOf('uOldWall.z')).toBeGreaterThan(aged.indexOf('uOldChips.w'));
    // Spots at three widths and the chips, and of the worn lacquer the flecks at two widths, the flakes off its
    // edge, the islands left in it and the flakes left along its edge, and the grain of the bare silver (round dark
    // places, whose mean stands for them where they are finer than a pixel): each left out where it is narrower than a
    // pixel; no texture is read for them and no clock: the room's two reads are the mirror's own and one soft copy.
    expect((aged.match(/speck\(/g) ?? []).length).toBe(10);
    expect(aged).toContain('float grain = mix(uOldGrain.w, speck(bp * uOldGrain.x + vWhat.y + 113.0, 0.8, 0.7, own + 131.0), grainFine);');
    // The mean that stands for the grain is a number of the settings, not of the shader's text.
    expect(ornamentSettings.mercury.bare.tarnish.mean).toBe(0.21);
    expect(aged).not.toMatch(/mix\(0\.21,/);
    expect(aged).not.toMatch(/texture|sampler|uTime|uFrame/);
    expect((old.match(/room\(/g) ?? []).length).toBe(3);
    expect(aged).toContain('vec3 fineOf = 1.0 - smoothstep(0.12, 0.45, length(fwidth(b)) * uOldCells);');
    expect(aged).not.toMatch(/texture|uTime|gl_FragCoord|cameraPosition/);
    // The settings: three widths from fine to coarse, each rarer than the last, and a spot is never brighter than
    // the soft light it stands in.
    expect(Q.spots.cells[0]).toBeGreaterThan(Q.spots.cells[1]);
    expect(Q.spots.cells[1]).toBeGreaterThan(Q.spots.cells[2]);
    expect(Q.spots.share[0]).toBeGreaterThan(Q.spots.share[2]);
    expect(Q.spots.gives).toBeLessThanOrEqual(1);
    expect(Q.worn.deep).toBeGreaterThan(ornamentSettings.mirror.mottle.deep);
    // The catalogue's gold is light and thins to a pale gold; its burgundy and its red are deep and do not.
    const bright = (hex: string): number => { const l = lacquerOf(linear(hex), 'Mercury'); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
    expect(bright('#C9A24B')).toBeGreaterThanOrEqual(Q.thin.to);
    expect(bright('#6B1524')).toBeLessThanOrEqual(Q.thin.from);
    expect(bright('#B3121E')).toBeLessThanOrEqual(Q.thin.from);
    expect(Q.thin.white).toBeLessThan(1);
    // A deep colour of a bright hue lies thick: the lacquer of Forest, of Navy and of a deep teal is as bright as
    // the gold's or brighter than the red's, and the colour itself is deep. The approved pair does not move by it:
    // the gold may lie as thin as before (1, and its number the whole 3), the red was thick and is.
    const own = (hex: string): number => { const c = linear(hex); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    expect(Q.thin.deep[0]).toBeLessThan(Q.thin.deep[1]);
    expect(bright('#1F5A3A')).toBeGreaterThan(Q.thin.to);
    expect(bright('#1F8F8A')).toBeGreaterThan(Q.thin.to);
    expect(bright('#1B2A52')).toBeGreaterThan(Q.thin.from);
    for (const deep of ['#1F5A3A', '#1F8F8A', '#1B2A52', '#B3121E', '#6B1524']) {
      expect(own(deep), deep).toBeLessThanOrEqual(Q.thin.deep[0]);
      expect(thinOf(linear(deep)), deep).toBe(0);
      expect(finishNumber({ colour: linear(deep), finish: 'Mercury' }), deep).toBeCloseTo(3.4, 12);
    }
    // Every pale colour of the catalogue lies as it did: its number is the whole 3, the drawing's turn times 1.
    for (const pale of ['#C9A24B', '#E2CEA5', '#C5CAD0', '#F2EEE6', '#9CC6DA', '#E3A3AE']) {
      expect(own(pale), pale).toBeGreaterThanOrEqual(Q.thin.deep[1]);
      expect(thinOf(linear(pale)), pale).toBe(1);
      expect(finishNumber({ colour: linear(pale), finish: 'Mercury' }), pale).toBe(3);
    }
    // Between the two it turns evenly, and no number reaches the half the next finish would be told by; a finish
    // that is not the old silvering carries nothing past its whole, whatever its colour.
    const mid = thinOf([0.3, 0.3, 0.3]);
    expect(mid).toBeCloseTo(0.5, 12);
    expect(finishNumber({ colour: [0.3, 0.3, 0.3], finish: 'Mercury' })).toBeCloseTo(3.2, 12);
    expect(finishNumber({ colour: [0, 0, 0], finish: 'Mercury' })).toBeLessThan(3.5);
    for (const finish of ['Mirror', 'Satin', 'Glitter'] as const) expect(finishNumber({ colour: linear('#1F5A3A'), finish })).toBe(finishCode(finish));
    expect(finishNumber({ colour: linear('#1F5A3A') })).toBe(0);
    expect(Q.thick.over).toBeGreaterThanOrEqual(1);
    expect(Q.thick.keeps).toBeLessThanOrEqual(1);
    expect(Q.thick.veil).toBeLessThan(1);
    // The wall begins inside the outline and inside the rim's reach, and is darker than the silvering.
    expect(Q.wall.from).toBeGreaterThan(Q.wall.soft);
    expect(Q.wall.from).toBeLessThan(0.7);
    expect(Q.wall.gives).toBeLessThan(Q.milk.veil);
    // The worn lacquer (the third variant): one ragged place of bare silver and, over the whole ball, lesser
    // patches and flecks; a rule in the same place. How much of it a ball has and where it lies are numbers of
    // the ball: every line of them reads the ball's own number.
    for (const name of ['uOldBare', 'uOldBareIs', 'uOldSilver', 'uOldIsles', 'uOldLeft', 'uOldLesser', 'uOldFleck', 'uOldTarnish', 'uOldGrain', 'uOldWarm']) expect(aged, name).toContain(name);
    expect(aged).toContain('float wear = mix(uOldBare.x, uOldBare.y, hash3(vec3(own, 4.3, 5.1)));');
    // Of the whole number the ball was given, taken back out of what a pixel is told: a number that is a last
    // place off from one pixel to the next must not make a ball most worn here and not worn beside it.
    // (The cure of Dec 13, 8:35 PM MT, on the lead's word of 7:48 PM MT: taken back once at the head of main, for
    // every seed of a hash and not the wear's alone. A hash moves by 0.015 to 0.05 with a last place of the number,
    // MEASURED, so a speck whose cell's hash lay that near its share was cut along a triangle. The gate: one line
    // takes the number back, and no call that hashes a seed is handed the number as it comes: 17 seeds of specks,
    // dust, hairs, flakes, scratches and scuffs, and the hash that turns the scuff.)
    expect(text.split('float own = floor(vWhat.y / 0.37 + 0.5) * 0.37;').length).toBe(2);
    const body = text.slice(text.indexOf('float own = floor(vWhat.y / 0.37 + 0.5) * 0.37;'));
    let seeds = 0;
    for (const name of ['speck', 'pitAt', 'dustSpecks', 'dustHairs', 'flake', 'scratches', 'scuffLines']) {
      for (let at = body.indexOf(`${name}(`); at >= 0; at = body.indexOf(`${name}(`, at + 1)) {
        if (/[A-Za-z0-9_]/.test(body[at - 1] ?? '')) continue;
        let deep = 0;
        let end = at + name.length;
        let comma = -1;
        for (; end < body.length; end += 1) {
          const c = body[end];
          if (c === '(') deep += 1;
          else if (c === ')') { deep -= 1; if (deep === 0) break; }
          else if (c === ',' && deep === 1) comma = end;
        }
        const seed = body.slice(comma + 1, end);
        expect(seed, body.slice(at, end + 1)).not.toContain('vWhat');
        expect(seed, body.slice(at, end + 1)).toMatch(/^ own( \+ [0-9.]+( \* (low|\(low \+ 1\.0\)))?)?$/);
        seeds += 1;
      }
    }
    // Nineteen today: the pit of a new mirror has its own call (pitAt) beside the old silvering's speck.
    expect(seeds).toBe(19);
    expect(body).toContain('hash3(vec3(own, 3.3, 8.1))');
    // The one way a new mirror's pits lie is the ball's own too: three hashes of its number, no place and no lens.
    expect(text).toContain('vec3 lay = vec3(hash3(vec3(own, 1.1, 2.3)), hash3(vec3(own, 4.7, 6.1)), hash3(vec3(own, 8.3, 9.7))) - 0.5;');
    expect(body).not.toMatch(/hash3\(vec3\(vWhat/);
    expect(ageSeedOf({ seed: 396 })).toBeCloseTo(396 * 0.37, 9);
    // Of a ball's wear one share is its one place (the fourth of uOldLeft), the rest lies over the whole ball.
    expect(aged).toContain('float reach = asin(sqrt(clamp(0.7225 * wear * uOldLeft.w, 0.0, 1.0)));');
    expect(aged).toContain('float much = wear / max(uOldBare.y, 1e-3);');
    for (const line of aged.split('\n').filter((l) => /float (about|high) =/.test(l))) expect(line).toContain('hash3(vec3(own, ');
    for (const line of aged.split('\n').filter((l) => /float torn =/.test(l))) expect(line).toContain('vWhat.y');
    // Where the share of cells is none, no cell is asked.
    expect((aged.match(/step\(1e-3, clusters\) \* speck\(/g) ?? []).length).toBe(2);
    expect((aged.match(/flakeFine \* step\(1e-3, along\) \* speck\(/g) ?? []).length).toBe(2);
    // It lies over the spots, which stay in it as they are, under the chips and under the wall; the bare silver
    // reads the soft copy and the soft light, never the clear mirror but for the glass's own face; it is tarnished
    // (darkest at its edges) and grained, and the lacquer left in it is lit by what falls on it, a mirror neither.
    expect(aged).toContain('vec3 worn = uOldSilver.rgb * tarnish * (1.0 - thin.y * smoothstep(0.35, 0.8, m)) * mix(falls, dim, uOldBare.z);');
    expect(aged).toContain('float dark = max(1.0 - deep, ');
    expect(aged).toContain('float deep = 1.0 - smoothstep(1.0 - uOldTarnish.x, 1.0, field);');
    const worn = aged.indexOf('col = mix(col, seen * face + (1.0 - face) * mix(worn, falls * vLacquer * uOldTarnish.w, left), bare);');
    expect(worn).toBeGreaterThan(aged.indexOf('uOldGone.x'));
    expect(worn).toBeLessThan(aged.indexOf('uOldChips.w'));
    // Its edge is soft by a pixel at most a quarter of the place's half width, both ways alike, so a far ball wears
    // no veil of silver past its place; and a cloud finer than two pixels to its cell is left out of the tearing.
    expect(aged).toContain('float edge = uOldBareIs.y + min(0.5 * fwidth(field), 0.25);');
    expect(aged).toContain('float bare = step(1e-3, wear) * (1.0 - smoothstep(1.0 - edge, 1.0 + edge, field));');
    expect(aged).toContain('vec2 tornFine = 1.0 - smoothstep(0.25, 0.5, length(fwidth(b)) * uOldBareIs.x * vec2(2.6, 6.5));');
    // A ball of the least share has none of it: no place, no lesser patch, no fleck and no flake, each by the step
    // of its wear; and a ball a little worn has next to no lesser patch: its cloud must stand over nine tenths.
    expect((aged.match(/step\(1e-3, wear\)/g) ?? []).length).toBe(3);
    expect(aged).toContain('float clusters = much * smoothstep(');
    expect(aged).toContain('float over = mix(uOldLesser.y, uOldLesser.z, much);');
    expect(Q.bare.lesser.none).toBeGreaterThanOrEqual(0.9);
    expect(Q.bare.lesser.most).toBeLessThan(Q.bare.lesser.none);
    // The settings: the share runs from O3's none to O1's 0.21, which is a place between a quarter and a half
    // of the ball across; the bare silver is a grey, darker than the lacquer's veil is bright.
    expect(Q.bare.share[0]).toBe(0);
    expect(Q.bare.share[1]).toBeGreaterThanOrEqual(0.15);
    expect(Q.bare.share[1]).toBeLessThanOrEqual(0.27);
    const across = Math.sqrt(0.7225 * Q.bare.share[1]);
    expect(across).toBeGreaterThan(0.25);
    expect(across).toBeLessThan(0.5);
    expect(Math.max(...Q.bare.silver) - Math.min(...Q.bare.silver)).toBeLessThan(0.3 * Math.max(...Q.bare.silver));
    expect(Math.max(...Q.bare.silver)).toBeLessThan(1);
    expect(Q.bare.mirror).toBeLessThanOrEqual(1);
    expect(Q.bare.at[0]).toBeGreaterThan(-1);
    expect(Q.bare.at[1]).toBeLessThan(1);
    expect(Q.bare.main).toBeGreaterThan(0);
    expect(Q.bare.main).toBeLessThan(1);
    expect(Q.bare.tears.reduce((a, c) => a + c, 0)).toBeCloseTo(1, 9);
    expect(Q.bare.lesser.cells).toBeLessThan(Q.bare.cells);
    expect(Q.bare.flakes.cells).toBeGreaterThan(Q.bare.cells);
    expect(Q.bare.flecks.cells[1]).toBeGreaterThan(Q.bare.flecks.cells[0]);
    expect(Q.bare.tarnish.cells).toBeGreaterThan(Q.bare.flecks.cells[1]);
    expect(Q.bare.tarnish.dark).toBeLessThan(1);
    expect(Q.bare.tarnish.grain).toBeLessThan(1);
    for (const c of Q.bare.tarnish.warm) expect(c).toBeLessThanOrEqual(1);
    // The tarnished silver stays a grey by the measure's own rule: its lowest channel over 0.7 of its highest.
    expect(Math.min(...Q.bare.silver.map((c, i) => c * Q.bare.tarnish.warm[i]!))).toBeGreaterThan(0.7 * Math.max(...Q.bare.silver.map((c, i) => c * Q.bare.tarnish.warm[i]!)));
  });

  it('draws the glitter finish from a field of the ball\'s own: a flake stays where it is and lies as it lies, whatever the lens does', () => {
    const G = ornamentSettings.glitter;
    expect(finishCode('Glitter')).toBe(2);
    expect(isReal({ family: 'glass', finish: 'Glitter' })).toBe(true);
    const linear = (hex: string): [number, number, number] => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
    const red = linear('#B3121E');
    const most = Math.max(...red);
    const kept = lacquerOf(red, 'Glitter');
    for (let i = 0; i < 3; i += 1) expect(kept[i]!).toBeCloseTo(G.lacquer.gain * (red[i]! / most) ** G.lacquer.power, 6);
    const ball: PlacedBall = { centre: [0, 1, 0], radius: 0.0335, capRadius: 0.011, plainCap: false, colour: red, stem: null, seed: 5, finish: 'Glitter' };
    expect(Array.from(ballRows([ball]).slice(4, 8))[3]).toBe(2);

    // The drawing: the glitter's lines stand first and read the ball's finish.
    const text = ballFragment();
    const from = text.indexOf('if (vWhat.x < 0.5 && vWhat.z > 1.5 && vWhat.z < 2.5) {');
    const to = text.indexOf('} else if (vWhat.x < 0.5 && vWhat.z > 0.5 && vWhat.z < 1.5) {');
    expect(from).toBeGreaterThan(0);
    expect(to).toBeGreaterThan(from);
    const glitter = text.slice(from, to);
    // The field is the ball's own: the place on the ball as the ball itself has it, and the ball's own number.
    expect(glitter).toContain('vec3 b = normalize(vField);');
    expect(glitter).toContain('flake(b, cells, px * cells, n, side, up, eye, own + 13.0 * low)');
    expect(glitter).not.toMatch(/uTime|gl_FragCoord|uTakenAt|uWave/);
    // One flake: where it is in its cell, how it leans and how bright it is are numbers of its cell and the ball's
    // alone. Neither the lens nor the place in the room is read before the flake's mirrored line is.
    const rule = text.slice(text.indexOf('vec3 flake('), text.indexOf('// The fine scratches'));
    const lies = rule.slice(rule.indexOf('vec3 a = abs(b);'), rule.indexOf('vec3 way = reflect('));
    expect(lies.length).toBeGreaterThan(100);
    expect(lies).toContain('vec2 cell = floor(p);');
    expect(lies).toContain('vec3 k = vec3(c, face * 37.0 + seed);');
    expect((lies.match(/hash3\(k \+/g) ?? []).length).toBe(2);
    expect((lies.match(/hash3\(key \+/g) ?? []).length).toBe(4);
    // A few flakes lie loose and lean farther than the rest, by the cell's own number too: a share of them, and
    // more than once as far.
    expect(lies).toContain('if (hash3(key + 11.9) < uGlitterLoose.x) lean *= uGlitterLoose.y;');
    expect(G.loose.share).toBeGreaterThan(0);
    expect(G.loose.share).toBeLessThan(0.25);
    expect(G.loose.times).toBeGreaterThan(1);
    expect(lies).not.toMatch(/eye|vWorld|cameraPosition|uTime|gl_FragCoord/);
    expect(rule).not.toMatch(/uTime|gl_FragCoord/);
    // The pixel is read for two things: which grid is drawn, so that no cell is narrower than the settings' pixels,
    // and how soft the seam between two flakes is.
    expect(glitter).toContain('float px = sqrt(length(dFdx(b)) * length(dFdy(b)));');
    expect(glitter).toContain('log2(max(uGlitter.x * uGlitter.y * px, 1e-6))');
    expect(G.pixels).toBeGreaterThanOrEqual(1);
    // At the rim, where a flake is seen edge on, the flakes run into their gleam: all of them before the very edge.
    // The turn is the glass's own, read before the drifts tilt the flakes: the rim stays where the glass has it.
    expect(glitter).toContain('float turned = 1.0 - dot(n, eye);');
    expect(glitter.indexOf('float turned = 1.0 - dot(n, eye);')).toBeLessThan(glitter.indexOf('n = normalize(n + uGlitterDrift.y * drift);'));
    expect(glitter).toContain('smoothstep(uGlitterRim.x, uGlitterRim.y, turned)');
    expect(G.rim[0]).toBeLessThan(G.rim[1]);
    expect(G.rim[1]).toBeLessThanOrEqual(1);
    // The flakes that are drawn stand over the even gleam of the many that are finer, by a share of the light:
    // the two together are still one light, whatever the share.
    expect(glitter).toContain('lit = mix(all, lit, uGlitterHue.w * (1.0 - off));');
    expect(G.grain).toBeGreaterThan(0);
    expect(G.grain).toBeLessThanOrEqual(1);
    // The coarsest grid still has a few cells across the ball.
    expect(G.cells / 2 ** G.doublings).toBeGreaterThanOrEqual(4);
    // The spread of the flakes' brightness is a share: at 1 the dimmest flake gives back nothing, never less.
    expect(G.spark).toBeGreaterThanOrEqual(0);
    expect(G.spark).toBeLessThanOrEqual(1);
    // What the flakes and the lacquer under them give back of the light is no more than they are handed (the
    // flakes are weighed so that together they give the settings' share of it at every width of their seams).
    expect(Math.max(...G.hue)).toBeLessThanOrEqual(1);
    expect((G.lacquer.gain * (1 - G.white) + G.white) * G.gives + G.lacquer.gain * G.soft).toBeLessThanOrEqual(1);
    // Gold glitter is a copper of its own (O1g), not the gold of the mirror, and the lighter ball of the two beside
    // the red: its strongest part stands over the red's, and still it gives back no more than it is handed.
    const gold = lacquerOf(linear('#C9A24B'), 'Glitter');
    const copper = G.lacquer.hues[0]!.hue;
    expect(G.lacquer.hues.map((h) => h.of)).toEqual(['#C9A24B']);
    for (let i = 0; i < 3; i += 1) expect(gold[i]!).toBeCloseTo(G.lacquer.gain * copper[i]! ** G.lacquer.power, 6);
    expect(gold[0]!).toBeGreaterThan(kept[0]!);
    expect(gold[0]! / kept[0]!).toBeLessThan(1.4);
    expect(gold[1]! / gold[0]!).toBeGreaterThan(0.45);
    expect(gold[1]! / gold[0]!).toBeLessThan(0.65);
    expect(gold[2]! / gold[0]!).toBeLessThan(0.35);
    const mirrorGold = lacquerOf(linear('#C9A24B'), 'Mirror');
    expect(gold[1]! / gold[0]!).toBeLessThan(mirrorGold[1]! / mirrorGold[0]!);
    expect((Math.max(...gold) * (1 - G.white) + G.white) * G.gives + Math.max(...gold) * G.soft).toBeLessThanOrEqual(1);
    // The second drawing (O1 has no round dark patch): the flakes lie in drifts a third of the ball wide or wider,
    // each tilting its flakes one way, so the dark of the room stands in the ball in ragged places. The drift is a
    // field of the ball's own place, as the flakes are. The third drawing (decision (250), point 4): the flakes
    // lean less than the first's 0.3, so the bright places are wide and the dark ones dark (the brightest ring at
    // twice the middle or more), and a flake reads a softer copy of the room than the satin's gleam is wide.
    expect(G.lean).toBeGreaterThan(0);
    expect(G.lean).toBeLessThan(0.3);
    expect(G.copy).toBeGreaterThanOrEqual(3);
    expect(G.drift.cells).toBeGreaterThanOrEqual(1);
    expect(G.drift.cells).toBeLessThanOrEqual(3);
    expect(G.drift.tilt).toBeGreaterThan(0);
    expect(G.drift.tilt).toBeLessThan(1);
    expect(glitter).toContain('n = normalize(n + uGlitterDrift.y * drift);');
    expect(glitter.slice(0, glitter.indexOf('n = normalize(n + uGlitterDrift.y * drift);'))).not.toMatch(/vWorld|cameraPosition/);
    // The rim: at the very edge the flakes keep less than all of their light, and they begin to stand in one
    // another's way before they have all run into their gleam. It is not the darkest place (O1's rim is lighter
    // than its middle): toward the rim the flakes one sees are those turned to the lens, so the glass's line is
    // bent to the lens there by a share of its length, from where the flakes begin to stand in one another's way.
    expect(G.edge[1]).toBeLessThan(1);
    expect(G.edge[1]).toBeGreaterThan(0.5);
    expect(G.edge[0]).toBeGreaterThan(0);
    expect(G.edge[0]).toBeLessThan(G.rim[0]);
    expect(G.faces).toBeGreaterThan(0);
    expect(G.faces).toBeLessThanOrEqual(1);
    expect(glitter).toContain('n = normalize(n + uGlitterDrift.z * smoothstep(uGlitterRim.z, 1.0, turned) * eye);');
    expect(glitter.indexOf('n = normalize(n + uGlitterDrift.y * drift);')).toBeLessThan(glitter.indexOf('n = normalize(n + uGlitterDrift.z * smoothstep(uGlitterRim.z, 1.0, turned) * eye);'));
    // A lit bulb in a flake: a share of what the flake's own colour did not take of the bulb's light comes back
    // uncoloured, off the flake's clear face; never more than all of it, and none where the colour took none.
    expect(G.glint).toBeGreaterThan(0);
    expect(G.glint).toBeLessThanOrEqual(1);
    expect(glitter).toContain('uGlitterDrift.w * max(vec3(0.0), vec3(1.0) - tint) * points');
    expect(glitter).toContain('vec3 tint = mix(vLacquer, vec3(1.0), uGlitterOf.y) * uGlitterHue.rgb;');
    // It is laid on the shape the ball has: the quilted ball's faces are set before the finish is read.
    expect(text.indexOf('abs(vShape.w) > 0.5')).toBeGreaterThan(0);
    expect(text.indexOf('abs(vShape.w) > 0.5')).toBeLessThan(from);
  });

  it('hangs the real ball close under its twig: a seated hook\'s wire is 8 mm, where its stand-in\'s place gave 8 to 20', () => {
    // M1's ball hangs with its loop's top about a cap's height under the twig. The ball's top was 20 mm under the
    // hang point for every size (ORNAMENT_HOOK, the stand-in's, which stays): a wire of 7.6 to 19.5 mm on this
    // design. Raised by its own rule (hookRise) each wire is the settings' 8 mm; a ball whose stem was nearer
    // keeps its place and its shorter wire, and none is moved down.
    expect(ornamentSettings.hook.wire).toBe(0.008);
    const seen: Record<string, number> = {};
    const hung = new Set<string>();
    const short: string[] = [];
    for (const feet of [7.5, 6]) {
      const { tree, asks, balls } = firstDesign(feet);
      for (const o of asks) hung.add(o.size);
      let seated = 0;
      let exact = 0;
      let drops = 0;
      balls.forEach((ball, i) => {
        const o = asks[i]!;
        // Where its top hung 20 mm under the hang point: a ball's middle is its glass stand-in's, and a drop,
        // shorter than its stand-in, hangs by its top where its stand-in's top was.
        const hung = hangPoint(tree, o.at);
        const stood: [number, number, number] = ball.drop ? [hung.x, hung.y - ORNAMENT_HOOK - ball.radius, hung.z] : ornamentCentre(tree, { at: o.at, family: 'glass', size: o.size });
        if (ball.drop) {
          const shaped = ornamentCentre(tree, { at: o.at, family: 'shaped', size: o.size });
          expect(stood[1] + ball.radius, `hang point ${o.at}`).toBeCloseTo(shaped[1] + (ornamentWidth(o.size) * 1.5) / 2, 12);
          expect(stood[1] - ball.radius, `hang point ${o.at}`).toBeGreaterThan(shaped[1] - (ornamentWidth(o.size) * 1.5) / 2);
          drops += 1;
        }
        const rise = ball.centre[1] - stood[1];
        expect([ball.centre[0], ball.centre[2]], `hang point ${o.at}`).toEqual([stood[0], stood[2]]);
        expect(rise, `hang point ${o.at}`).toBeGreaterThanOrEqual(0);
        // Never past the stem: the ball's top stays under the hang point.
        expect(rise, `hang point ${o.at}`).toBeLessThan(ORNAMENT_HOOK);
        const hook = hookOf(ball);
        // Raising a ball unseats no hook: one that was seated at the stand-in's place is seated still.
        const before = hookOf({ ...ball, centre: stood });
        expect(hook.seated, `hang point ${o.at}`).toBe(before.seated);
        if (!hook.seated) {
          expect(rise, `hang point ${o.at}`).toBe(0);
          return;
        }
        seated += 1;
        // 8 mm, but for a stem far to the side, whose hook would lean too far to be seated: there the wire is as
        // long as the least slope of a seated hook makes it, 0.6 up for 1 across (hookRise). A stem nearer than
        // that is not moved from: the ball keeps its place and a shorter wire, no shorter than a hook can be.
        const side = Math.hypot(ball.stem!.at[0] - ball.centre[0], ball.stem!.at[2] - ball.centre[2]);
        const leaning = (side * Math.sqrt(1 + 0.6 * 0.6) + ornamentSettings.stem + 2 * ornamentSettings.hook.strand - ornamentSettings.hook.curl) * 1000;
        if (rise === 0) {
          expect(hook.length, `hang point ${o.at}`).toBeGreaterThanOrEqual(ornamentSettings.hook.short);
          expect(hook.length * 1000, `hang point ${o.at}`).toBeLessThan(8);
          short.push(`${feet} ft ${o.at} ${(o as { design: string }).design} ${o.size} ${(hook.length * 1000).toFixed(1)}`);
        } else expect(hook.length * 1000, `hang point ${o.at}`).toBeGreaterThan(7.5);
        expect(hook.length * 1000, `hang point ${o.at}`).toBeLessThanOrEqual(Math.max(8, leaning) + 1e-6);
        if (Math.abs(hook.length - 0.008) < 1e-9) exact += 1;
        expect(hook.length, `hang point ${o.at}`).toBeLessThanOrEqual(before.length + 1e-12);
        seen[o.size] = (seen[o.size] ?? 0) + 1;
      });
      // How many of the hooks are seated is the fir's own, by where its stems stand: of the first 20 balls, 18 on
      // the tall tree and 17 on the short one on the fir of look 05aadad, 20 and 18 on the fir of look d43838c; of
      // the 48 balls and drops of the theme's fill for 600 bulbs, 48 on the tall tree and 43 on the short (44 with
      // the fill for 400: MEASURED Dec 13, 8:05 PM MT). On each it is as before the raise, which the line above
      // holds hook by hook; this line holds that most of them are seated at all: 40 of the 48 at least.
      // The first view's real ornaments, to the theme's own count: the Mercury in Mirror, the Matte in Satin, the
      // Ribbed in Mirror, the Quilted in Glitter and the Teardrops in Mirror, each kind its fair share (with the
      // theme's 48: 10, 10, 10, 9 and 9). Five in six of them are seated at the least (40 of 48).
      expect(themeCount()).toBeGreaterThan(0);
      expect(balls.length).toBe(themeCount());
      expect(drops, 'the drops').toSatisfy(fair);
      expect(seated, `${feet} ft`).toBeGreaterThanOrEqual((themeCount() * 5) / 6);
      console.log(`${feet} ft: ${seated} of ${balls.length} hooks seated; ${exact} of them on wires of 8 mm to the last place`);
    }
    // Each size the design hangs is among them.
    expect(hung.size).toBeGreaterThan(0);
    expect(Object.keys(seen).sort()).toEqual([...hung].sort());
    // Two keep a shorter wire today: a Matte ball of the tall tree on 7.4 mm and the Small ball of the short at
    // hang point 399 on 7.6 (7.6 both before the crown's loop was of thinner wire: the hook rests 0.27 mm higher in
    // a Medium ball's loop and 0.32 in a Large one's, so a ball that keeps its place has a wire as much shorter, and
    // a raised one hangs as much lower on its 8 mm; the one at 399 is Small and its plain cup's loop is as it was.
    // The theme's fill for 600 bulbs hangs a Mercury ball there where the fill for 400 hung a Ribbed one: the
    // point, the size and the wire are the same). The
    // Small drop of the short tree at hang point 118, on 6.2 mm under the Small ball's wide cup, hangs on 8 mm
    // since a drop's cap follows its glass (capWidth).
    // (That is the record with the theme's 48 in three sizes: '7.5 ft 420 Matte Medium 7.4' and '6 ft 399 Mercury
    // Small 7.6'; with 72 Large it is six, three on each tree. The rule held here: few keep a shorter wire, on
    // the two trees together no more than one hook in 12 of the two counts, and which they are is told.)
    console.log(`on a shorter wire: ${short.join('; ') || 'none'}`);
    expect(short.length).toBeLessThanOrEqual((2 * themeCount()) / 12);
  });

  it('draws real in the fir only what is built: a design that is not built keeps its stand-in, in a built finish too; the ribbed ball alone wears ribs and the quilted one alone its diamonds', () => {
    const { tree, all, asks } = firstDesign(7.5);
    const kinds = (list: readonly { design: string; finish: string }[]): Record<string, number> => {
      const n: Record<string, number> = {};
      for (const o of list) n[`${o.design} ${o.finish}`] = (n[`${o.design} ${o.finish}`] ?? 0) + 1;
      return n;
    };
    // The first view (Classic): five kinds. Mercury in Mirror and Matte in Satin are the smooth ball and Ribbed in
    // Mirror the ball with its ribs, Quilted in Glitter the ball with its diamonds and the Teardrop in Mirror the
    // ball's glass drawn to a drop, and all are real.
    // Each kind hangs its fair share of the theme's count (with the theme's 48: 10, 10, 10, 9 and 9).
    const hangs = kinds(all as never);
    expect(Object.keys(hangs).sort()).toEqual(['Matte Satin', 'Mercury Mirror', 'Quilted Glitter', 'Ribbed Mirror', 'Teardrop Mirror']);
    for (const [k, n] of Object.entries(hangs)) expect(n, k).toSatisfy(fair);
    expect(all.length).toBe(themeCount());
    expect(kinds(asks as never)).toEqual(hangs);
    // The ribbed balls alone wear ribs and the quilted alone diamonds: the number the drawing reads for each is the
    // settings' count of ribs, less the count of diamonds, 0 for a smooth one; a drop's is its own number.
    const placed = asks.map((o) => placeBall(tree, o as never));
    const rows = ballRows(placed);
    placed.forEach((ball, i) => {
      const ribbed = (asks[i] as { design: string }).design === 'Ribbed';
      const quilted = (asks[i] as { design: string }).design === 'Quilted';
      const drop = (asks[i] as { design: string }).design === 'Teardrop';
      expect(ball.ribbed === true, `hang point ${ball.seed}`).toBe(ribbed);
      expect(ball.quilted === true, `hang point ${ball.seed}`).toBe(quilted);
      expect(ball.drop === true, `hang point ${ball.seed}`).toBe(drop);
      expect(rows[i * 24 + 23], `hang point ${ball.seed}`).toBe(ribbed ? ornamentSettings.ribs.count : quilted ? -ornamentSettings.quilt.count : drop ? SHAPE_DROP : 0);
    });
    expect(placed.filter((b) => b.ribbed).length).toBe(hangs['Ribbed Mirror']);
    expect(placed.filter((b) => b.quilted).length).toBe(hangs['Quilted Glitter']);
    expect(placed.filter((b) => b.drop).length).toBe(hangs['Teardrop Mirror']);
    expect([isQuilted('Quilted'), isQuilted('Ribbed'), isQuilted(null), isQuilted(undefined)]).toEqual([true, false, false, false]);
    expect([isRibbed('Ribbed'), isRibbed('Mercury'), isRibbed(null), isRibbed(undefined)]).toEqual([true, false, false, false]);
    setOrnamentLook(true);
    try {
      const part = buildOrnaments(tree, all as never, boxSpace('test', [-3, 0, -3], [3, 3, 3]));
      try {
        // Every one of the theme's count is built and drawn real: no stand-in is left, and no pin.
        const standIns = (of: { group: THREE.Group }): Record<string, number> => Object.fromEntries((of.group.children[0]!.children as THREE.InstancedMesh[]).map((m) => [m.userData.family as string, m.count]));
        expect(part.count).toBe(themeCount());
        expect(standIns(part)).toEqual({});
        // The same ornaments with every Ribbed ball asked as Snow Scene, which is not built: so many fewer are real.
        // The design alone parts them.
        const fewer = buildOrnaments(tree, (all as { design: string }[]).map((o) => (o.design === 'Ribbed' ? { ...o, design: 'Snow Scene' } : o)) as never, boxSpace('test', [-3, 0, -3], [3, 3, 3]));
        try {
          expect(fewer.count).toBe(themeCount());
          expect(standIns(fewer)).toEqual({ glass: hangs['Ribbed Mirror'], pin: hangs['Ribbed Mirror'] });
        } finally { fewer.dispose(); }
        // And with every Teardrop asked as the Spire, which is not built: the part holds the stand-ins and the
        // real balls side by side (9 and 39 of the theme's 48), and each stand-in hangs on its pin.
        const spires = buildOrnaments(tree, (all as { design: string }[]).map((o) => (o.design === 'Teardrop' ? { ...o, design: 'Spire' } : o)) as never, boxSpace('test', [-3, 0, -3], [3, 3, 3]));
        try {
          expect(spires.count).toBe(themeCount());
          expect(standIns(spires)).toEqual({ shaped: hangs['Teardrop Mirror'], pin: hangs['Teardrop Mirror'] });
        } finally { spires.dispose(); }
      } finally { part.dispose(); }
    } finally {
      setOrnamentLook(null);
    }
  });

  it('says where an ornament is drawn: the real ball at its raised place with the switch on, every other at its stand-in\'s', () => {
    const { tree, asks, balls } = firstDesign(7.5);
    let raised = 0;
    let drops = 0;
    try {
      asks.forEach((o, i) => {
        if (balls[i]!.drop) {
          // A drop is drawn where its own glass hangs with the switch on, and at its stand-in's with it off; the
          // shaped family with no design named, and a shaped design that is not built, keep the stand-in's.
          const shaped = ornamentCentre(tree, { at: o.at, family: 'shaped', size: o.size });
          const ask = { at: o.at, family: 'shaped', design: 'Teardrop', size: o.size, finish: 'Mirror' };
          setOrnamentLook(false);
          expect(drawnCentre(tree, ask), `hang point ${o.at}`).toEqual(shaped);
          setOrnamentLook(true);
          expect(drawnCentre(tree, ask), `hang point ${o.at}`).toEqual([...balls[i]!.centre]);
          expect(drawnCentre(tree, { ...ask, finish: 'Glitter' }), `hang point ${o.at}`).toEqual([...balls[i]!.centre]);
          expect(drawnCentre(tree, { ...ask, finish: 'Mercury' }), `hang point ${o.at}`).toEqual([...balls[i]!.centre]);
          expect(drawnCentre(tree, { ...ask, finish: 'Crackle' }), `hang point ${o.at}`).toEqual(shaped);
          expect(drawnCentre(tree, { ...ask, design: 'Spire' }), `hang point ${o.at}`).toEqual(shaped);
          expect(balls[i]!.centre[1], `hang point ${o.at}`).toBeGreaterThan(shaped[1]);
          drops += 1;
          return;
        }
        const stood = ornamentCentre(tree, { at: o.at, family: 'glass', size: o.size });
        // The switch off: the stand-in's place, whatever the finish.
        setOrnamentLook(false);
        expect(drawnCentre(tree, { at: o.at, family: 'glass', size: o.size, finish: 'Mirror' }), `hang point ${o.at}`).toEqual(stood);
        setOrnamentLook(true);
        // The switch on: the place the real ball is built at, with no colour asked for.
        expect(drawnCentre(tree, { at: o.at, family: 'glass', size: o.size, finish: 'Mirror' }), `hang point ${o.at}`).toEqual([...balls[i]!.centre]);
        // A finish that is not real yet, and a family that is not glass, keep the stand-in's place.
        expect(isReal({ family: 'glass', finish: 'Crackle' })).toBe(false);
        expect(drawnCentre(tree, { at: o.at, family: 'glass', size: o.size, finish: 'Crackle' }), `hang point ${o.at}`).toEqual(stood);
        // The satin finish is real: a satin ball is drawn at the same raised place as a mirror one.
        expect(isReal({ family: 'glass', finish: 'Satin' })).toBe(true);
        expect(drawnCentre(tree, { at: o.at, family: 'glass', size: o.size, finish: 'Satin' }), `hang point ${o.at}`).toEqual([...balls[i]!.centre]);
        expect(drawnCentre(tree, { at: o.at, family: 'shaped', size: o.size, finish: 'Mirror' }), `hang point ${o.at}`).toEqual(ornamentCentre(tree, { at: o.at, family: 'shaped', size: o.size }));
        // A design that is built is drawn at the raised place; one that is not built keeps the stand-in's, in a
        // finish that is built too.
        for (const design of ['Mercury', 'Matte', 'Ribbed', 'Quilted']) expect(drawnCentre(tree, { at: o.at, family: 'glass', design, size: o.size, finish: 'Mirror' }), `hang point ${o.at}`).toEqual([...balls[i]!.centre]);
        for (const design of ['Starry Night', 'Snow Scene']) expect(drawnCentre(tree, { at: o.at, family: 'glass', design, size: o.size, finish: 'Mirror' }), `hang point ${o.at}`).toEqual(stood);
        if (balls[i]!.centre[1] > stood[1]) raised += 1;
      });
    } finally {
      setOrnamentLook(null);
    }
    // Most of them are raised, so the two places are not the same place by chance.
    expect(raised).toBeGreaterThan(10);
    expect(drops, 'the drops').toSatisfy(fair);
  });

  it('draws a wire that is thin in the picture by the room\'s soft light, and keeps a near wire\'s glint', () => {
    // A wire three pixels wide turns half round within them: as a mirror, one pixel holds the fire and the next the
    // dark fir (the orange points on the hook's edge beside M1). The share of its light that is the soft light
    // rises with how far the face turns from one pixel to the next, read before the face is turned to the eye.
    const text = ballFragment();
    const lines = text.split('\n').map((l) => l.trim());
    const turnsAt = lines.indexOf('float turns = length(fwidth(n));');
    expect(turnsAt).toBeGreaterThan(lines.indexOf('vec3 n = normalize(vNormal);'));
    expect(turnsAt).toBeLessThan(lines.indexOf('if (dot(n, eye) < 0.0) n = -n;'));
    expect(lines).toContain('float thin = smoothstep(uThin.x, uThin.y, turns);');
    // The steel never gives less soft light than its own share; the loop's brass is a mirror when near.
    expect(lines).toContain('float share = steel ? max(uSteelIs.x, thin) : thin;');
    // With the hook's glint (on without being named, decision (947)) the soft light is made in a line of its own;
    // taken off by its word the line is the one of before it.
    expect(lines).toContain('light = mix(light, softly, share);');
    setHookGlintLook(hookGlintFromAddress('?look=all,-hookglint'));
    const before = ballFragment().split('\n').map((l) => l.trim());
    setHookGlintLook(null);
    expect(before).toContain('light = mix(light, room(vWorld, n, uLods - 1.0) * (steel ? uSteelIs.y : 1.0), share);');
    expect(before).not.toContain('light = mix(light, softly, share);');
    expect(lines).toContain('face *= 1.0 - share;');
    // A round wire W pixels wide turns about pi / W a pixel: wholly soft at 6 pixels and thinner (the hook beside
    // M1 is 3), a mirror as before at 26 and wider.
    const [from, to] = ornamentSettings.hook.thin;
    expect(Math.PI / 6).toBeGreaterThanOrEqual(to);
    expect(Math.PI / 26.5).toBeLessThanOrEqual(from);
    expect(from).toBeLessThan(to);
  });

  it('gives the small ball the plain cup and the medium and the large the crown', () => {
    expect(ornamentSettings.cap.style).toEqual({ Small: 'plain', Medium: 'crown', Large: 'crown' });
    const tree = growTree('fraser', 6, config.seed);
    const cap = (size: string): boolean => placeBall(tree, { at: 10, family: 'glass', size, colour: '#b08d3c', finish: 'Mirror' } as never).plainCap;
    expect(cap('Small')).toBe(true);
    expect(cap('Medium')).toBe(false);
    expect(cap('Large')).toBe(false);
    // The two caps share their corners: the plain cup differs from the crown at corners of the sheet and of the
    // loop's wire (the crown's is the thinner) and nowhere else.
    // The round ring of the thicker wire is on without being named (decision (957), point 5): on the nearest make the
    // crown's top stands over the plain cup's by the wire's growth, twice 0.007 of the cap's radius (decision (958),
    // point 4). The old value, both tops at one height on every make, is kept as the case under the off word.
    for (const [ringOn, level] of [[false, 0], [false, 1], [false, 2], [true, 0], [true, 1], [true, 2]] as const) {
      setRingRoundLook(ringOn ? null : false);
      const grows = ringOn && level === 0 ? 2 * (ringRound.wire - ornamentSettings.loop.wire) : 0;
      const shape = ballShape(level);
      expect(shape.capPlain.length).toBe(shape.cap.length);
      let differs = 0;
      let wire = 0;
      const tops = [-Infinity, -Infinity];
      for (let k = 0; k < shape.mat.length; k += 1) {
        const same = [0, 1, 2].every((q) => shape.cap[k * 3 + q] === shape.capPlain[k * 3 + q]);
        if (shape.mat[k] !== MAT_SHEET && shape.mat[k] !== MAT_WIRE) expect(same).toBe(true);
        else if (!same) differs += 1;
        if (shape.mat[k] === MAT_WIRE) {
          wire += 1;
          // Either loop's top is at one height: no corner of either stands over it.
          const top = ornamentSettings.cap.tall + ornamentSettings.loop.over + ornamentSettings.loop.ring + ornamentSettings.loop.wire;
          expect(shape.cap[k * 3 + 1]!).toBeLessThanOrEqual(top + grows + 1e-6);
          expect(shape.capPlain[k * 3 + 1]!).toBeLessThanOrEqual(top + 1e-6);
          [tops[0], tops[1]] = [Math.max(tops[0]!, shape.cap[k * 3 + 1]!), Math.max(tops[1]!, shape.capPlain[k * 3 + 1]!)];
        }
      }
      expect(differs).toBeGreaterThan(0);
      expect(wire).toBeGreaterThan(0);
      expect(tops[0]! - tops[1]!).toBeCloseTo(grows, 6);
    }
    setRingRoundLook(null);
    expect(2 * (ringRound.wire - ornamentSettings.loop.wire)).toBeCloseTo(0.014, 9);
  });

  it('wears two brasses: the crown a matte sheet lit from all its side of the room, the plain cup the brass it was taken in', () => {
    // The lead's order of 2:14 PM MT, Dec 13: the crown's front mirrored the dark room and stood black at the door
    // ((26,16,11) under a mean of (103,83,66)). Its finish alone moves: no form, no triangle, no pin.
    const brass = ornamentSettings.brass;
    // The plain cup keeps the brass of 83b7802, taken beside M1 on Dec 12, number for number.
    expect(brass.cup.colour).toEqual([0.8, 0.62, 0.36]);
    expect([brass.cup.rough, brass.cup.soft, brass.cup.softKeeps, brass.cup.patina]).toEqual([0.7, 0.44, 0.6, 0.4]);
    // The crown is matte: most of its light is the room's soft light, and that is read five ways.
    expect(brass.soft).toBeGreaterThanOrEqual(0.8);
    expect(brass.lean).toBeGreaterThan(30);
    expect(brass.lean).toBeLessThan(90);
    expect(brass.ownPool).toBeGreaterThan(0);
    expect(brass.ownPool).toBeLessThan(1);
    const text = ballFragment();
    const lines = text.split('\n').map((l) => l.trim());
    // The cup is told from the crown by the sheet's own number (1.25 for 1), and each takes its own brass.
    expect(lines).toContain('bool cup = sheet && vWhat.x > 1.125;');
    expect(lines).toContain('vec3 metal = steel ? uSteel.rgb : (abs(fract(vWhat.x + 0.5) - 0.75) < 0.125 ? uCup : uBrass);');
    // The crown's loop is of a darker wire than its sheet (O1's), the plain cup's is not: told by the same number.
    expect(brass.wire).toBeGreaterThanOrEqual(0.6);
    expect(brass.wire).toBeLessThan(1);
    expect(lines).toContain('if (!sheet && !steel && !(abs(fract(vWhat.x + 0.5) - 0.75) < 0.125)) metal *= uLoopKeeps;');
    // The loop over a plain cup is of the cup's brass: its wire is told as the sheet is (2.25 for 2).
    expect(readFileSync(new URL('../src/world/ornaments/balls.ts', import.meta.url), 'utf8')).toContain('vWhat = vec3(mat > 0.5 && mat < 2.5 ? mat + 0.25 * plain : mat, c.w, b.w);');
    expect(lines).toContain('vec4 dull = cup ? vec4(uCupIs.y, uCupIs.z, uDull.z, uCupIs.w) : uDull;');
    // The cup reads the room the one way it faces, as it did; the crown what falls on it from all its side.
    expect(lines).toContain('vec3 falls = cup ? room(vWorld, n, uLods - 1.0) : fallsOn(vWorld, n, uLods - 1.0);');
    const falls = text.slice(text.indexOf('vec3 fallsOn('), text.indexOf('// The lit bulbs near this ball along a mirrored line'));
    expect(falls.split('room(from,').length - 1).toBe(5);
    // No clock, no chance and no lens in it: the sheet's own face and place alone.
    expect(falls).not.toMatch(/uTime|cameraPosition|gl_FragCoord|hash3/);
  });

  it('wears a crown lower than it was under a loop taller than it was, the loop\'s top where it stood, and cuts the skirt into nine tabs where it is drawn', () => {
    const C = ornamentSettings.cap;
    const O = ornamentSettings.loop;
    // The film aims by the loop's top (loopOver), with or without a look word: the sum is the one the cap of 0.72
    // and the loop of 0.42 over 0.2 gave, to the last bit, so that no ball or lens moves.
    expect(C.tall + O.over + O.ring + O.wire).toBe(0.72 + 0.2 + 0.42 + 0.042);
    expect(C.tall).toBeLessThan(0.72);
    // The wire is O1's, a third thinner than it was. With the top held, the place where the hook rests in the loop
    // (hookFoot) stands 0.028 of the cap's radius higher than it did: 0.27 mm on a Medium ball, 0.32 on a Large.
    expect(O.wire).toBe(0.028);
    // The plain cup's loop is as it was, to the last bit: its top and the hook's place in it.
    const K = C.cup.loop;
    expect(C.tall + K.over + O.ring + K.wire).toBe(0.72 + 0.2 + 0.42 + 0.042);
    expect(C.tall + K.over + O.ring - K.wire).toBe(0.72 + 0.2 + 0.42 - 0.042);
    expect(C.tall + O.over + O.ring - O.wire - (0.72 + 0.2 + 0.42 - 0.042)).toBeCloseTo(0.028, 9);
    // What of the loop stands over the cap's top: 0.66 of the cap's radius before, 0.91 on O1.
    const over = O.over + O.ring + O.wire;
    expect(over).toBeGreaterThan(0.8);
    expect(over).toBeLessThanOrEqual(0.98);
    // The ring's foot is in either cap's top, the crown's and the plain cup's.
    expect(C.tall + O.over - O.ring - O.wire).toBeLessThan(Math.min(C.tall, C.cup.tall));
    // The crown's height comes from below, its top held: 0.75 of its radius from the tabs' tips to its top (O1:
    // 0.77 to 0.83). The tips lean out to lie on the shoulder: at their radius the glass of a Medium ball is not
    // above them, and a Large ball's stands less than a twentieth of the cap's radius over them.
    expect(C.tall + C.under).toBeCloseTo(0.75, 9);
    expect(C.flare).toBeGreaterThan(1);
    const glassOver = (size: string): number => {
      const [r, c] = [ORNAMENT_WIDTH[size]! / 2, C.width[size]! / 2];
      return C.under - (r - Math.sqrt(r * r - C.flare * c * C.flare * c)) / c;
    };
    expect(glassOver('Medium')).toBeLessThan(0.005);
    expect(glassOver('Large')).toBeLessThan(0.05);
    // The neck of glass runs from inside the cap to under the top of the smallest ball that wears it, and is
    // narrower than the cap: it shows in the slits.
    expect(C.neck).toBeLessThan(1);
    for (const size of ['Small', 'Medium', 'Large']) {
      const [r, c] = [ORNAMENT_WIDTH[size]! / 2, C.width[size]! / 2];
      expect(C.neckFoot * c, size).toBeGreaterThan(r - Math.sqrt(r * r - C.neck * c * C.neck * c));
    }
    // The skirt is a plain round sheet at every level: its foot is level, at the tabs' tips. The tabs are not in
    // its corners.
    for (const level of [0, 1, 2] as const) {
      const shape = ballShape(level);
      const round = ornamentSettings.levels.shapes[level]!.cap;
      const foot: number[] = [];
      for (let k = shape.mat.length - 1; k >= 0 && foot.length < round; k -= 1) if (shape.mat[k] === MAT_SHEET) foot.push(shape.cap[k * 3 + 1]!);
      expect(foot.length, String(level)).toBe(round);
      for (const y of foot) expect(y).toBeCloseTo(-C.under, 6);
      let low = Infinity;
      for (let k = 0; k < shape.mat.length; k += 1) if (shape.mat[k] === MAT_SHEET) low = Math.min(low, shape.cap[k * 3 + 1]!);
      expect(low).toBeCloseTo(-C.under, 6);
    }
    // The slits end under the rolled rim, more than half the crown's height over the tips, and a row of the
    // sheet's corners stands at their end.
    expect(slitTop()).toBeCloseTo(-C.under + C.scallop, 9);
    expect(slitTop()).toBeLessThan(C.tall - C.roll - C.rim * 2.4);
    expect(slitTop() + C.under).toBeGreaterThan(0.5 * (C.tall + C.under));
    const near = ballShape(0);
    let atSlit = 0;
    for (let k = 0; k < near.mat.length; k += 1) if (near.mat[k] === MAT_SHEET && Math.abs(near.cap[k * 3 + 1]! - slitTop()) < 1e-6) atSlit += 1;
    expect(atSlit).toBe(ornamentSettings.levels.shapes[0].cap);
    // The tabs are a rule where the sheet is drawn: nine round, cut through where a cut is wider than a pixel
    // and a half and darkened where it is narrower, each tab turned flat and pressed. The plain cup has none.
    const text = ballFragment();
    expect(C.tabs.count).toBe(9);
    const lines = text.split('\n').map((line) => line.trim());
    expect(lines).toContain('if (sheet && !cup && vField.y < uTabs.z + 0.04 && uTabs.x > 0.5) {');
    expect(lines).toContain('if (d < 0.0 && high < 0.7 * uTabs.w && gap > 1.5 * px) discard;');
    expect(lines).toContain('pressed *= 1.0 - uTabsIs.w * clamp(0.5 - d / px, 0.0, 1.0) * min(1.0, gap / px);');
    const rule = text.slice(text.indexOf('float pressed = 1.0;'), text.indexOf('float facing = clamp(dot(n, eye), 0.0, 1.0);', text.indexOf('float pressed = 1.0;')));
    expect(rule).toContain('bosses(at)');
    // No clock, no chance and no lens in it, and no picture read: the cap's own place and the ball's own number.
    expect(rule).not.toMatch(/uTime|cameraPosition|gl_FragCoord|hash3|texture|vWorld/);
  });

  it('keeps one ball with its hardware at 6,944, 1,062 and 438 triangles at the three levels (6,504 the nearest under -roundring)', () => {
    // Worked out from the levels' numbers (ornamentSettings.levels.shapes), not read from the shapes:
    //   the glass, turned from top to foot: round x (2 x rings - 2);
    //   the neck inside the cap (near and middle only): 2 x the greater of 8 and round(cap / 3);
    //   the cap: a fan of `cap` at its top and 2 x cap for each further row: 11 rows near, 5 middle, 3 far;
    //   the loop: 2 x steps x sides; the hook: 2 x steps x sides x strands.
    // near:   60 x 58 = 3480, neck 2 x 24 = 48, cap 72 x (1 + 2 x 9) = 1368, loop 2 x 20 x 5 = 200: 5096; hook 2 x 44 x 4 x 2 = 704; 5800.
    // middle: 28 x 26 = 728, neck 2 x 9 = 18, cap 28 x (1 + 2 x 3) = 196, loop 2 x 8 x 3 = 48: 990; hook 2 x 12 x 3 x 1 = 72; 1062.
    // far:    20 x 18 = 360, no neck, cap 8 x (1 + 2 x 1) = 24, loop 2 x 4 x 3 = 24: 408; hook 2 x 5 x 3 x 1 = 30; 438.
    //         (12 x 10 = 120, 168 and 198 before decision (771), point 2, of Dec 16: the far ball had corners.)
    const rows = [11, 5, 3];
    const sums = ornamentSettings.levels.shapes.map((L, level) => {
      const glass = L.round * (2 * L.rings - 2);
      const neck = level < 2 ? 2 * Math.max(8, Math.round(L.cap / 3)) : 0;
      const cap = L.cap * (1 + 2 * (rows[level]! - 2));
      const loop = 2 * L.loop[0] * L.loop[1];
      const hook = 2 * L.hook[0] * L.hook[1] * L.hook[2];
      return [glass + neck + cap + loop, hook];
    });
    expect(sums).toEqual([[5096, 1408], [990, 72], [408, 30]]);
    // The old values, kept as the case under the off word: the levels' own loop of 20 by 5 on the nearest make.
    setRingRoundLook(false);
    ([0, 1, 2] as const).forEach((level) => {
      expect(ballShape(level).triangles).toBe(sums[level]![0]);
      expect(hookShape(level).triangles).toBe(sums[level]![1]);
    });
    expect(sums.map(([ball, hook]) => ball! + hook!)).toEqual([6504, 1062, 438]);
    // With no word (decision (957), point 5) the nearest make's ring is 2 x 40 x 8 = 640 for 200: 5,096 becomes 5,536
    // and the ball with its hardware 6,944 for 6,504. The far makes are as they were.
    setRingRoundLook(null);
    const round = 2 * ringRound.loop[0] * ringRound.loop[1] - 2 * ornamentSettings.levels.shapes[0].loop[0] * ornamentSettings.levels.shapes[0].loop[1];
    expect(round).toBe(440);
    expect(([0, 1, 2] as const).map((level) => ballShape(level).triangles)).toEqual([5536, 990, 408]);
    expect(([0, 1, 2] as const).map((level) => ballShape(level).triangles + hookShape(level).triangles)).toEqual([6944, 1062, 438]);
  });

  it('takes a wider own picture only for a frame drawn whole that asks one, and says what a picture weighs', () => {
    const own = ornamentSettings.picture.ownSize;
    // The live app's frames keep the settings' width whatever the film asked.
    expect(ownFacesFor(false, null)).toBe(own);
    expect(ownFacesFor(false, 1024)).toBe(own);
    expect(ownFacesFor(true, null)).toBe(own);
    expect(ownFacesFor(true, 1024)).toBe(1024);
    // Never a narrower one, and nothing that is not a whole number of pixels.
    expect(ownFacesFor(true, own / 2)).toBe(own);
    expect(ownFacesFor(true, 1000.5)).toBe(own);
    // Six faces of four half floats a pixel, with the smaller copies: a third more than the faces alone.
    expect(pictureBytes(1)).toBe(48);
    expect(pictureBytes(2)).toBe(48 * 5);
    expect(pictureBytes(512) / 2 ** 20).toBeCloseTo(16, 0);
    expect(pictureBytes(1024) / 2 ** 20).toBeCloseTo(64, 0);
    expect(pictureBytes(1024) / pictureBytes(512)).toBeCloseTo(4, 3);
  });

  it('raises no number under zero to a power (decision (412), point 3)', () => {
    // GLSL leaves pow(x, y) undefined for x under 0, and for x at 0 with y at 0 or under. The three powers of one
    // less the facing take a facing held to 0..1: a normal a hair longer than one gave a base a hair under zero.
    const text = ballFragment();
    expect(text).not.toContain('float facing = max(dot(n, eye), 0.0);');
    expect(text.split('float facing = clamp(dot(n, eye), 0.0, 1.0);').length - 1).toBe(3);
    // Every power the program takes, read one by one on Dec 14: a new one is read before this number moves.
    //   pow(hash3(...), uPitLaw.y): a hash in 0..1, a power over zero.
    //   pow(longer, ...) twice: longer is 1.3 or more.
    //   pow(1.0 - facing, 5.0) twice and pow(1.0 - (sheet ? facing : max(facing, ...)), 5.0): the three above.
    //   pow(vLacquer, vec3(uOldDeep.x)), pow(lac, vec3(1.0 + rimIs.y * rim)), pow(vLacquer, vec3(uOldGone.y)):
    //   a lacquer is never under zero (lacquerOf) and each power is over zero.
    expect(text.split('pow(').length - 1).toBe(9);
    expect(text.split('pow(1.0 - ').length - 1).toBe(3);
    for (const finish of BALL_FINISHES) for (const c of lacquerOf([0.7, 0.07, 0.12], finish)) expect(c).toBeGreaterThanOrEqual(0);
    expect(ornamentSettings.mirror.pits.skew).toBeGreaterThan(0);
    expect(ornamentSettings.mirror.pits.lay.oval).toBeGreaterThan(0);
    expect(ornamentSettings.mirror.rim.deep).toBeGreaterThanOrEqual(0);
    expect(ornamentSettings.mercury.rim.deep).toBeGreaterThanOrEqual(0);
    expect(ornamentSettings.mercury.thick.over).toBeGreaterThan(0);
    expect(ornamentSettings.mercury.spots.deep).toBeGreaterThan(0);
  });
});
