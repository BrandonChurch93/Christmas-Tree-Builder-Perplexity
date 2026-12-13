// The quilting of the design Quilted (src/world/ornaments/balls.ts, ornamentSettings.quilt): the diamond's own
// sums, held against the text the drawing runs and against the slopes they claim. No picture is drawn here.
import { describe, expect, it } from 'vitest';
import { ballFragment, ballRows, isQuilted, isRibbed, quiltFace, shapeCode, type PlacedBall } from '../src/world/ornaments/balls';
import { ornamentSettings } from '../src/world/ornaments/ornamentSettings';

const Q = ornamentSettings.quilt;
const PER = Q.count / (2 * Math.PI);
/** A place of the unit ball by the quilting's own map: so many diamonds round, so many up. */
const at = (u: number, v: number): [number, number, number] => {
  const y = Math.tanh(v / PER);
  const waist = Math.sqrt(1 - y * y);
  const turn = u / PER;
  return [waist * Math.cos(turn), y, -waist * Math.sin(turn)];
};
const face = (u: number, v: number) => quiltFace(at(u, v), Q.count, Q.deep, Q.ends);
const waistAt = (v: number): number => Math.sqrt(1 - Math.tanh(v / PER) ** 2);

describe('the quilting of the quilted ball', () => {
  it('holds the numbers read off O2: fifteen diamonds round, a furrow 5 per cent of the radius deep at the waist', () => {
    expect(Q).toEqual({ designs: ['Quilted'], count: 15, deep: 0.05, ends: [0.85, 0.96], fine: [3, 8] });
    // The near level has a whole number of corners to a diamond, three or more; the diamonds are drawn into them
    // there and into no other level, whose corners are too few.
    const rounds = ornamentSettings.levels.shapes.map((l) => l.round / Q.count);
    expect(rounds.map((n) => n >= 3 && Number.isInteger(n))).toEqual([true, false, false]);
    expect([isQuilted('Quilted'), isQuilted('Ribbed'), isQuilted(null), isQuilted(undefined)]).toEqual([true, false, false, false]);
    expect(isRibbed('Quilted')).toBe(false);
  });

  it('tells the drawing a ball\'s shape in one number: its ribs, minus its diamonds, 0 for a smooth ball', () => {
    const ball: PlacedBall = { centre: [0, 1, 0], radius: 0.03, capRadius: 0.008, plainCap: false, colour: [0.5, 0.1, 0.1], stem: null, seed: 3 };
    expect([shapeCode(ball), shapeCode({ ...ball, ribbed: true }), shapeCode({ ...ball, quilted: true })]).toEqual([0, ornamentSettings.ribs.count, -Q.count]);
    const rows = ballRows([ball, { ...ball, ribbed: true }, { ...ball, quilted: true }]);
    expect([rows[23], rows[47], rows[71]]).toEqual([0, 20, -15]);
  });

  it('keeps the points on the round and lays the furrows inside it, diamonds that stand on their points', () => {
    // A diamond's point: half a diamond round from a whole number, or half a diamond up. On the round.
    for (const [u, v] of [[0.5, 0], [3.5, 1], [0, 0.5], [7, -1.5], [4.5, -2]] as const) expect(face(u, v).inside, `${u}, ${v}`).toBeCloseTo(0, 9);
    // Its four corners: half a diamond round or up from its point. As deep as the settings say at the waist, less
    // by the waist's own width elsewhere.
    for (const [u, v] of [[0, 0], [1, 0], [0.5, 0.5], [0.5, -0.5], [3, 1], [3.5, 1.5]] as const) expect(face(u, v).inside, `${u}, ${v}`).toBeCloseTo(Q.deep * waistAt(v), 9);
    // Its four sides are furrows of one depth, from corner to corner.
    for (const k of [0, 0.1, 0.25, 0.4, 0.5]) for (const way of [1, -1]) expect(face(k, way * k).inside / waistAt(k)).toBeCloseTo(Q.deep, 9);
    // From the point to the middle of a side the glass falls evenly: a flat face.
    for (const k of [0.05, 0.1, 0.2]) expect(face(0.5 + k, k).inside / waistAt(k)).toBeCloseTo(Q.deep * 4 * k, 9);
    // Nowhere is the glass outside the round or deeper than a furrow at the waist.
    for (let i = 0; i <= 60; i += 1) for (let j = -40; j <= 40; j += 1) {
      const f = face(i / 20, j / 10);
      expect(f.inside).toBeGreaterThanOrEqual(0);
      expect(f.inside).toBeLessThanOrEqual(Q.deep + 1e-12);
    }
    // Every diamond of a row is the same, and the rows stand half a diamond apart, each offset by half a diamond.
    for (const [du, dv] of [[1, 0], [9, 0], [0.5, 0.5], [0.5, -0.5]] as const) expect(face(0.13 + du, 0.21 + dv).inside / waistAt(0.21 + dv)).toBeCloseTo(face(0.13, 0.21).inside / waistAt(0.21), 9);
    // A diamond is as tall as it is wide on the glass: half a diamond up from the waist is as far as half a diamond round.
    const up = Math.asin(at(0, 0.5)[1]);
    expect(up).toBeCloseTo(Math.PI / Q.count, 2);
  });

  it('runs out into plain glass toward cap and foot', () => {
    for (const y of [0.96, 0.99, 1, -0.97, -1]) {
      const waist = Math.sqrt(Math.max(1 - y * y, 0));
      const f = quiltFace([waist * 0.6, y, waist * 0.8], Q.count, Q.deep, Q.ends);
      expect([f.inside, f.round, f.up].map((n) => Math.abs(n))).toEqual([0, 0, 0]);
    }
    // Below the first height it is whole: the depth by the waist alone.
    const y = 0.84;
    const waist = Math.sqrt(1 - y * y);
    let deepest = 0;
    for (let i = 0; i < 400; i += 1) deepest = Math.max(deepest, quiltFace([waist * Math.cos(i / 400), y, -waist * Math.sin(i / 400)], Q.count, Q.deep, Q.ends).inside);
    expect(deepest).toBeGreaterThan(0.9 * Q.deep * waist);
    expect(deepest).toBeLessThanOrEqual(Q.deep * waist + 1e-12);
  });

  it('tells the slopes its own shape has, round the ball and up it', () => {
    const h = 1e-6;
    const places: [number, number][] = [[0.2, 0.05], [0.4, 0.3], [0.7, -0.2], [3.3, 1.6], [5.1, -1.2], [9.4, 2.3], [2.2, -2.7], [6.6, 3.3]];
    for (const [u, v] of places) {
      const p = at(u, v);
      const up = Math.asin(p[1]);
      const turn = Math.atan2(-p[2], p[0]);
      const of = (a: number, b: number) => quiltFace([Math.cos(b) * Math.cos(a), Math.sin(b), -Math.cos(b) * Math.sin(a)], Q.count, Q.deep, Q.ends);
      const f = of(turn, up);
      // Round the ball: the fall over a step of the turn, by the waist's own length.
      expect(f.round, `${u}, ${v}`).toBeCloseTo((of(turn + h, up).inside - of(turn - h, up).inside) / (2 * h) / Math.cos(up), 4);
      // Up the ball: the fall over a step of the height's angle.
      expect(f.up, `${u}, ${v}`).toBeCloseTo((of(turn, up + h).inside - of(turn, up - h).inside) / (2 * h), 4);
    }
    // A face's lean at the waist: under 20 degrees, the same on all four faces of a diamond.
    const leans = [[0.6, 0.02], [0.5, 0.1], [0.4, 0.02], [0.5, -0.1]].map(([u, v]) => { const f = face(u!, v!); return Math.hypot(f.round, f.up - 0); });
    for (const lean of leans) expect(lean).toBeCloseTo((Math.SQRT2 * Q.deep * Q.count) / Math.PI, 1);
    expect((Math.atan(Math.max(...leans)) * 180) / Math.PI).toBeLessThan(20);
  });

  it('runs the same sums in the drawing', () => {
    const text = ballFragment();
    for (const line of [
      'vec3 quiltFace(vec3 unit, float count, vec3 is) {',
      'float y = clamp(unit.y, -0.9999, 0.9999);',
      'float waist = sqrt(1.0 - y * y);',
      'float per = count / 6.2831853;',
      'float u = atan(-unit.z, unit.x) * per;',
      'float v = 0.5 * log((1.0 + y) / (1.0 - y)) * per;',
      'float x = 2.0 * fract(u + v) - 1.0;',
      'float z = 2.0 * fract(u - v) - 1.0;',
      'bool first = abs(x) >= abs(z);',
      'float m = first ? abs(x) : abs(z);',
      'float w = clamp((abs(y) - is.y) / (is.z - is.y), 0.0, 1.0);',
      'float keeps = 1.0 - w * w * (3.0 - 2.0 * w);',
      'float fades = -6.0 * w * (1.0 - w) / (is.z - is.y) * sign(y) * waist;',
      'float round = 2.0 * per * (first ? sign(x) : sign(z));',
      'float up = 2.0 * per * (first ? sign(x) : -sign(z));',
      'return vec3(is.x * waist * keeps * m, is.x * keeps * round, is.x * (keeps * up + (waist * fades - y * keeps) * m));',
      // The face leans by the two slopes, and a diamond narrower than a few pixels is drawn smooth.
      'vec3 lobe = ribbed ? ribLobe(unit, vShape.w, uRibs.xy) : quiltFace(unit, -vShape.w, uQuilt);',
      'float fine = ribbed ? smoothstep(uRibs.z, uRibs.w, wide) : smoothstep(uQuiltFine.x, uQuiltFine.y, wide);',
      'vec3 leant = normalize(n + fine * (round * lobe.y + rise * lobe.z) / (1.0 - lobe.x));',
      // The shape is the glass's alone, and only of a ball that wears one.
      'if (vWhat.x < 0.5 && abs(vShape.w) > 0.5) {',
    ]) expect(text.includes(line), line).toBe(true);
  });
});
