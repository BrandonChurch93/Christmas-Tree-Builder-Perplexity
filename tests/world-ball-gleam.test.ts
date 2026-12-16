// The balls' gleam (decision (367), point 4): the glass mirrors the lit fir it hangs in, a Satin ball carries the
// strand's bulbs as small points, and a small Mirror ball reads the shared picture as finely as its width asks.
// It stands behind a word of its own and is on unless the look word says -ballgleam. No picture is drawn here: the
// tests read the rules the drawing is built from, with the word on and with it off.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { BULB_POOL_GLSL } from '../src/world/lights/pool';
import { ballFragment, buildRealBalls, bulbsFor, bulbsMost, bulbsRow, pointsFor, type PlacedBall, type ToldBulb } from '../src/world/ornaments/balls';
import { ballGleamFromAddress, ballGleamOn, ornamentSettings, setBallGleamLook } from '../src/world/ornaments/ornamentSettings';
import { boxSpace } from '../src/world/ornaments/roomSpace';

const S = ornamentSettings;

// A number as the glass's text writes it.
const glslOf = (x: number): string => (Number.isInteger(x) ? x.toFixed(1) : String(x));

// The share of a point the glass keeps by where it stands on the ball (satin.points.keep), as the text writes it.
const KEEP = `(1.0 - smoothstep(${glslOf(S.satin.points.keep[0])}, ${glslOf(S.satin.points.keep[1])}, lean))`;

// What a reading gives with the satin's points turned on or off by their one word; the word is put back after.
function satinPoints<T>(on: boolean, read: () => T): T {
  const points = S.satin.points as { on: boolean };
  const was = points.on;
  points.on = on;
  try {
    return read();
  } finally {
    points.on = was;
  }
}

/** A renderer that draws nothing. */
function renderer(): THREE.WebGLRenderer {
  let target: unknown = null;
  return {
    info: { render: { calls: 0, triangles: 0 } },
    coordinateSystem: THREE.WebGLCoordinateSystem,
    getRenderTarget: () => target,
    setRenderTarget: (t: unknown) => { target = t; },
    getActiveCubeFace: () => 0,
    getActiveMipmapLevel: () => 0,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(960, 540),
    render: () => {},
    renderBufferDirect: () => {},
  } as unknown as THREE.WebGLRenderer;
}

/** One small ball in a plain box and a row of thirty lit bulbs beside it, every one within the reach. */
function stage() {
  const ball: PlacedBall = { centre: [0, 1, 0], radius: 0.02, capRadius: 0.011, plainCap: false, colour: [0.6, 0.4, 0.1], stem: null, seed: 1 };
  const real = buildRealBalls([ball], { crown: null, pictureAt: [0, 1, 0], space: boxSpace('test', [-3, 0, -3], [3, 3, 3]) });
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.006, 6, 4), new THREE.MeshBasicMaterial(), 30);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 30; i += 1) bulbs.setMatrixAt(i, m.makeTranslation(0.05 + 0.015 * i, 1, 0));
  const scene = new THREE.Scene();
  scene.add(real.group, bulbs);
  scene.updateMatrixWorld(true);
  real.setBulbs([bulbs]);
  const lens = new THREE.PerspectiveCamera(30, 16 / 9, 0.01, 30);
  lens.position.set(0, 1, 3);
  lens.lookAt(0, 1, 0);
  lens.updateMatrixWorld(true);
  const drawer = real.group.children[0] as THREE.Mesh;
  const draw = (): void => drawer.onBeforeRender(renderer(), scene, lens, drawer.geometry, drawer.material as THREE.Material, null as never);
  return { real, draw };
}

describe('the balls\' gleam (decision (367), point 4)', () => {
  afterEach(() => setBallGleamLook(null));

  it('is on unless the look word says -ballgleam, and is not the needles\' word gleam', () => {
    expect(ballGleamFromAddress('')).toBe(true);
    expect(ballGleamFromAddress('?look=all')).toBe(true);
    expect(ballGleamFromAddress('?look=plain')).toBe(true);
    expect(ballGleamFromAddress('?look=all,-gleam')).toBe(true);
    expect(ballGleamFromAddress('?look=all,-ballgleam')).toBe(false);
    setBallGleamLook(false);
    expect(ballGleamOn()).toBe(false);
    setBallGleamLook(true);
    expect(ballGleamOn()).toBe(true);
  });

  it('leaves the drawing as it was with the word off: no lit crown, no finer copy, the short list of bulbs', () => {
    setBallGleamLook(false);
    const text = ballFragment();
    expect(text).not.toContain('firGlow');
    expect(text).not.toContain('fineLod');
    expect(text).toContain('vec3 seen = room(vWorld, way, 0.0);');
    expect(text).toContain('vec3 gleam = wideRoom(vWorld, way, uSatinIs.x, uLods - uSatinIs.y) + wideBulbs(way, uSatinIs.x);');
    expect(text).toContain('return mix(seen, uCrown.rgb, 1.0 - exp(-uCrown.a * inside));');
    expect(text).toContain(`j < ${S.lights.most}; j += 1`);
    expect(bulbsMost()).toBe(S.lights.most);
    expect(text.replace(BULB_POOL_GLSL, '').split('bulbFarAt(').length).toBe(2);
    // A bulb's point is drawn in the mirror's own measure, as it was.
    expect(text).toContain('float wide = max(size, px);\n    float off = sqrt(max(0.0, 2.0 - 2.0 * dot(r, to / far)));\n    float spot = (1.0 - smoothstep(0.6 * wide, wide, off)) * (size * size) / (wide * wide);');
    expect(text).not.toContain('dFdx(r)');
  });

  it('draws the lit fir in the crown\'s place, the bulbs as points in the satin and a finer copy in a small mirror, with no uniform more', () => {
    setBallGleamLook(false);
    const before = ballFragment();
    setBallGleamLook(true);
    const text = ballFragment();
    const G = S.ballGleam;
    // No uniform line in or out: the gleam's numbers stand in the text as constants, set where the text is made.
    const uniforms = (t: string): string[] => t.split('\n').filter((line) => line.startsWith('uniform '));
    expect(uniforms(text)).toEqual(uniforms(before));
    // The crown gives back the bulbs' light together in the lit needles' colour, on a ball with no picture of its own.
    expect(text).toContain(`if (vWhat.x < 0.5 && uOwn < 0.5 && uCrown.a > 0.0) firGlow = vec3(${G.fir.join(', ')}) * bulbFarAt((uToTree * vec4(vWorld, 1.0)).xyz);`);
    // The lit fir is lighter than its shade in every colour, and warm: more red than blue.
    G.fir.forEach((c, i) => expect(c).toBeGreaterThan(S.crown.colour[i]!));
    expect(G.fir[0]).toBeGreaterThan(G.fir[2]);
    expect(text).toContain('return mix(seen, uCrown.rgb + firGlow, 1.0 - exp(-uCrown.a * inside));');
    // The pool's far light is read twice now: once for the crown in the glass, once for cap and wire as before.
    expect(text.replace(BULB_POOL_GLSL, '').split('bulbFarAt(').length).toBe(3);
    // The satin keeps its wide gleam whole and carries each bulb as a small point over it: in the bulb's own light
    // with the satin's word on (decision (455)), a share of it uncoloured with that word off.
    expect(text).toContain('vec3 gleam = wideRoom(vWorld, way, uSatinIs.x, uLods - uSatinIs.y) + wideBulbs(way, uSatinIs.x);');
    const old = `col += ${G.points} * mix(vLacquer, vec3(1.0), ${G.white}) * bulbs(way);`;
    const withPoints = satinPoints(true, () => ballFragment());
    expect(withPoints).toContain(`col += ${glslOf(S.satin.points.gain)} * ${KEEP} * specks;`);
    expect(withPoints).not.toContain(old);
    expect(satinPoints(false, () => ballFragment())).toContain(old);
    expect(text).toBe(S.satin.points.on ? withPoints : satinPoints(false, () => ballFragment()));
    expect(G.points).toBeGreaterThan(0);
    expect(G.white).toBeGreaterThanOrEqual(0);
    expect(G.white).toBeLessThanOrEqual(1);
    // A new mirror's lacquer gives back a share of the soft light on it; the old silvering and the ball with its
    // own picture do not.
    expect(text).toContain(`if (!old && uOwn < 0.5) col += (1.0 - face) * ${G.body} * vLacquer * soft;`);
    expect(before).not.toContain('* vLacquer * soft;');
    // A small mirror reads a smaller copy of the shared picture; the ball with its own picture reads it as it did.
    expect(text).toContain('if (uOwn > 0.5) return 0.0;');
    expect(text).toContain(`return clamp(uLods + log2(max(span * ${2 / Math.PI / G.fine}, 1e-6)), 0.0, uLods);`);
    expect(text).toContain('vec3 seen = room(vWorld, way, finer);');
    expect(text).toContain('room(vWorld, way, max(uOldMilk.y, finer))');
    // The law by hand: a face of 256 is cut in 256 texels over a quarter turn. Where a pixel spans 16 of them the
    // copy read is the one three halvings down, which leaves `fine` texels to the pixel; where it spans less than
    // `fine` the picture is read whole.
    const lod = (span: number, faces: number): number => Math.min(Math.log2(faces), Math.max(0, Math.log2(faces) + Math.log2(span * (2 / Math.PI / G.fine))));
    const texel = Math.PI / 2 / 256;
    expect(lod(16 * texel, 256)).toBeCloseTo(Math.log2(16 / G.fine), 9);
    expect(lod(G.fine * texel, 256)).toBeCloseTo(0, 9);
    expect(lod(0.5 * texel, 256)).toBe(0);
    // A bulb's point is drawn in the mirror's own measure with the gleam as without it.
    expect(text).toContain('float wide = max(size, px);\n    float off = sqrt(max(0.0, 2.0 - 2.0 * dot(r, to / far)));\n    float spot = (1.0 - smoothstep(0.6 * wide, wide, off)) * (size * size) / (wide * wide);');
    // The picture's steps in the mirrored line stand in the satin's own points alone, and only with their word on.
    expect(satinPoints(false, () => ballFragment())).not.toContain('dFdx(r)');
    expect(satinPoints(true, () => ballFragment()).split('dFdx(r)').length).toBe(2);
    // The loops run over the gleam's count.
    expect(text).toContain(`j < ${G.most}; j += 1`);
    expect(bulbsMost()).toBe(G.most);
    expect(G.most).toBeGreaterThan(S.lights.most);
  });

  it('tells a ball the gleam\'s count of bulbs, nearest first, and the low level of the live page its short list', () => {
    setBallGleamLook(true);
    const row: ToldBulb[] = Array.from({ length: 30 }, (_, i) => ({ mesh: 0, i, x: 0.05 + 0.015 * i, y: 0, z: 0, half: 0.006 }));
    const told = bulbsFor([0, 0, 0], 0.02, row);
    expect(told.length).toBe(S.ballGleam.most);
    expect(told.map((q) => q.l.i)).toEqual(Array.from({ length: S.ballGleam.most }, (_, i) => i));
    expect(bulbsFor([0, 0, 0], 0.02, row, S.lights.most).length).toBe(S.lights.most);
    // On the page: a film frame or a still, and the live page at High, tell the gleam's count; the live page at Low,
    // which takes its picture once, keeps the settings' short list.
    const { real, draw } = stage();
    real.setWhole(true);
    real.setTime(1);
    draw();
    expect(real.stats.bulbs).toEqual([30, S.ballGleam.most]);
    real.setWhole(false);
    real.setQuality('high');
    real.setTime(2);
    draw();
    expect(real.stats.bulbs).toEqual([30, S.ballGleam.most]);
    real.setQuality('low');
    real.setTime(3);
    draw();
    expect(real.stats.bulbs).toEqual([30, S.lights.most]);
    real.setQuality('high');
    real.setTime(4);
    draw();
    expect(real.stats.bulbs).toEqual([30, S.ballGleam.most]);
    real.dispose();
  });

  it('gives a satin ball the bulbs as small sharp points of the bulbs\' own light, behind one word (decision (455))', () => {
    setBallGleamLook(true);
    const P = S.satin.points;
    const on = satinPoints(true, () => ballFragment());
    const off = satinPoints(false, () => ballFragment());
    const uniforms = (t: string): string[] => t.split('\n').filter((line) => line.startsWith('uniform '));
    // No uniform more: the numbers stand in the text.
    expect(uniforms(on)).toEqual(uniforms(off));
    // The points' own reading: as wide as the lacquer spreads it, burnt, never brighter than the bulb is drawn.
    const at = on.indexOf('vec3 satinBulbs(vec3 way) {');
    expect(at).toBeGreaterThan(0);
    const body = on.slice(at, on.indexOf('\n}', at));
    // With the strand off, and on the ball with its own picture, there is no point.
    expect(body).toContain('if (uLights.x < 0.5 || uOwn > 0.5) return vec3(0.0);');
    expect(body).toContain(`float least = ${glslOf(P.wide)};`);
    expect(body).toContain('float px = least * length(fwidth(r));');
    // A point smaller than that is round in the picture: so many pixels from the bulb's point by the picture's two
    // steps in the mirrored line, and no ring at the ball's rim.
    expect(body).toContain('float away = length(vec2(yy * dx - xy * dy, xx * dy - xy * dx)) / det;');
    expect(body).toContain(`spot = (1.0 - smoothstep(0.6 * least, least, away)) * min(1.0, ${glslOf(P.burns)} * (size * size) / (px * px));`);
    // The bulb's own colour and none of the lacquer's: a coloured set shows in its own colour.
    expect(body).toContain('sum += texelFetch(tLights, ivec2(2 * j + 1, row), 0).rgb * spot;');
    expect(body).not.toContain('vLacquer');
    expect(on.split('satinBulbs(').length).toBe(3);
    // It is still a satin: a point no narrower than the mirror's and a share of light no more than the bulb's.
    expect(P.wide).toBeGreaterThanOrEqual(S.lights.least);
    expect(P.burns).toBeGreaterThanOrEqual(1);
    expect(P.gain).toBeGreaterThan(0);
    expect(P.gain).toBeLessThanOrEqual(1);
    // The one word off: nothing of it is left in the text, and the old point stands in its place.
    expect(off).not.toContain('satinBulbs');
    expect(off).toContain(`col += ${S.ballGleam.points} * mix(vLacquer, vec3(1.0), ${S.ballGleam.white}) * bulbs(way);`);
    // With the balls' gleam off the word changes nothing.
    setBallGleamLook(false);
    expect(satinPoints(true, () => ballFragment())).toBe(satinPoints(false, () => ballFragment()));
    expect(satinPoints(true, () => ballFragment())).not.toContain('satinBulbs');
    setBallGleamLook(null);
  });

  it('keeps the satin\'s points to the body, with a list of their own, the word still off (decision (525))', () => {
    setBallGleamLook(true);
    const P = S.satin.points;
    // The word stands off: nothing a visitor sees is changed by this drawing.
    expect(P.on).toBe(false);
    const on = satinPoints(true, () => ballFragment());
    const off = satinPoints(false, () => ballFragment());
    // No point on the outer fifth of the ball: gone where the face leans from the eye by keep[1] of the radius.
    expect(P.keep[1]).toBeLessThanOrEqual(0.8);
    expect(P.keep[0]).toBeLessThan(P.keep[1]);
    expect(P.keep[0]).toBeGreaterThan(0);
    // A point stands where the eye's line, gone on through the ball and leant outward, passes the bulb: the bulbs
    // behind the ball over its body, and at the rim's fade a bulb no farther round than beside the ball.
    expect(on).toContain('vec3 leant = n - facing * eye;');
    expect(on).toContain(`float turn = ${glslOf(P.through)} * lean;`);
    expect(on).toContain('vec3 behind = lean > 1e-5 ? -eye * cos(turn) + (leant / lean) * sin(turn) : -eye;');
    expect(on).toContain('vec3 specks = satinBulbs(behind);');
    // A share of a point is drawn to its own greatest part: never past it, and none of the lacquer's colour.
    expect(on).toContain(`specks = mix(specks, vec3(max(specks.r, max(specks.g, specks.b))), ${glslOf(P.white)});`);
    expect(P.white).toBeGreaterThanOrEqual(0);
    expect(P.white).toBeLessThanOrEqual(1);
    expect(on).toContain(`col += ${glslOf(P.gain)} * ${KEEP} * specks;`);
    // The note says it true: the points are not mirrored.
    expect(on).toContain('The points are NOT mirrored: they are placed by a rule of the');
    expect(P.through * P.keep[1]).toBeLessThanOrEqual(Math.PI / 2);
    expect(off).not.toContain('vec3 behind');
    expect(off).not.toContain(KEEP);
    // The points read their own list past the places every glass reads; every other reading keeps its count.
    const most = bulbsMost();
    expect(satinPoints(true, () => bulbsRow())).toBe(most + P.most);
    expect(satinPoints(false, () => bulbsRow())).toBe(most);
    const at = on.indexOf('vec3 satinBulbs(vec3 way) {');
    const body = on.slice(at, on.indexOf('\n}', at));
    expect(body).toContain(`for (int j = ${most}; j < ${most + P.most}; j += 1) {`);
    const loops = (t: string): number => t.split(`for (int j = 0; j < ${most}; j += 1) {`).length - 1;
    expect(loops(off)).toBeGreaterThan(0);
    expect(loops(on)).toBe(loops(off));
    // The list: nearest first, within reach, none inside the ball, no two within `apart` degrees from the ball's middle.
    const bulb = (i: number, x: number, y: number, z: number): ToldBulb => ({ mesh: 0, i, x, y, z, half: 0.006 });
    const all = [bulb(0, 0.2, 0, 0), bulb(1, 0.1, 0, 0), bulb(2, 0.1, 0.01, 0), bulb(3, 0, 0.3, 0), bulb(4, 0, 0, 0.02), bulb(5, 0, 0, S.lights.reach + 0.1), bulb(6, -0.25, 0, 0)];
    // 1 is the nearest; 2 stands 5.7 degrees from it and 0 straight behind it: one point; 4 is in the ball, 5 out of reach.
    expect(pointsFor([0, 0, 0], 0.03, all).map((q) => q.l.i)).toEqual([1, 6, 3]);
    expect(pointsFor([0, 0, 0], 0.03, all, 2).map((q) => q.l.i)).toEqual([1, 6]);
    expect(pointsFor([0, 0, 0], 0.03, all, 40, 0).map((q) => q.l.i)).toEqual([1, 2, 0, 6, 3]);
    expect(P.apart).toBeGreaterThan(0);
    expect(P.most).toBeGreaterThan(0);
    // With the balls' gleam off the row is the settings' own.
    setBallGleamLook(false);
    expect(satinPoints(true, () => bulbsRow())).toBe(bulbsMost());
    setBallGleamLook(null);
  });
});
