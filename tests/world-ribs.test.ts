// The ribs of the design Ribbed (src/world/ornaments/balls.ts, ornamentSettings.ribs): the lobe's own sums, held
// against the text the drawing runs and against the slopes they claim. No picture is drawn here.
import { describe, expect, it } from 'vitest';
import { ballFragment, ribLobe } from '../src/world/ornaments/balls';
import { ornamentSettings } from '../src/world/ornaments/ornamentSettings';

const R = ornamentSettings.ribs;
/** A place of the unit ball: so many degrees up from the waist, a turn round it. */
const at = (upDeg: number, turn: number): [number, number, number] => {
  const up = (upDeg * Math.PI) / 180;
  return [Math.cos(up) * Math.cos(turn), Math.sin(up), -Math.cos(up) * Math.sin(turn)];
};
const lobe = (upDeg: number, turn: number) => ribLobe(at(upDeg, turn), R.count, R.deep, R.crease);
/** The turn at a share of a lobe: 0 a crease, 0.5 the crest, 1 the next crease. */
const turnAt = (share: number, of = 3): number => ((of + share) * 2 * Math.PI) / R.count;

describe('the ribs of the ribbed ball', () => {
  it('holds the numbers read off O2: twenty lobes, a crease 3.5 per cent of the radius deep at the waist', () => {
    // The run-out under the cap, by the lead's ruling (731) 3: from 0.85 of the radius up to 0.96. The foot has none.
    expect(R).toEqual({ designs: ['Ribbed'], count: 20, deep: 0.035, crease: 0.85, fine: [1.6, 4], ends: [0.85, 0.96] });
    // The near level has a whole number of corners to a lobe, three or more; the lobes are drawn into them there
    // and into no other level, whose corners are too few.
    const rounds = ornamentSettings.levels.shapes.map((l) => l.round / R.count);
    expect(rounds.map((n) => n >= 3 && Number.isInteger(n))).toEqual([true, false, false]);
  });

  it('keeps the crests on the round and lays the creases inside it, shallower toward cap and foot', () => {
    for (const up of [-80, -45, 0, 30, 60, 85]) {
      const waist = Math.cos((up * Math.PI) / 180);
      // The crest: on the round, and level.
      const crest = lobe(up, turnAt(0.5));
      expect(crest.inside).toBeCloseTo(0, 12);
      expect(crest.round).toBeCloseTo(0, 9);
      // The crease: as deep as the settings say at the waist, less by the waist's own width elsewhere, and level
      // round the ball: a soft line and not a cut.
      const crease = lobe(up, turnAt(1e-9));
      expect(crease.inside).toBeCloseTo(R.deep * waist, 9);
      expect(Math.abs(crease.round)).toBeLessThan(1e-5);
      // Nowhere is the glass outside the round or deeper than the crease.
      for (let i = 0; i <= 200; i += 1) {
        const l = lobe(up, turnAt(i / 200));
        expect(l.inside).toBeGreaterThanOrEqual(-1e-12);
        expect(l.inside).toBeLessThanOrEqual(R.deep * waist + 1e-12);
      }
    }
    // At the very top and foot there are no lobes.
    expect(ribLobe([0, 1, 0], R.count, R.deep, R.crease)).toEqual({ inside: 0, round: 0, up: -0 });
    expect(ribLobe([0, -1, 0], R.count, R.deep, R.crease).inside).toBe(0);
    // Every lobe is the same: twenty of them round the ball.
    for (const share of [0.1, 0.37, 0.8]) for (const of of [0, 7, 19]) expect(lobe(20, turnAt(share, of)).inside).toBeCloseTo(lobe(20, turnAt(share)).inside, 9);
  });

  it('tells the slopes its own shape has, round the ball and up it, with no step where the lobe turns over', () => {
    const h = 1e-6;
    for (const up of [-60, -20, 0, 35, 70]) {
      const waist = Math.cos((up * Math.PI) / 180);
      for (const share of [0.03, 0.1, 0.2, 0.4, 0.6, 0.77, 0.9, 0.97]) {
        const turn = turnAt(share);
        const l = lobe(up, turn);
        // Round the ball: the fall over a step of the turn, by the waist's own length.
        const round = (lobe(up, turn + h).inside - lobe(up, turn - h).inside) / (2 * h) / waist;
        expect(l.round).toBeCloseTo(round, 5);
        // Up the ball: the fall over a step of the height's angle.
        const dUp = (h * 180) / Math.PI;
        const rise = (lobe(up + dUp, turn).inside - lobe(up - dUp, turn).inside) / (2 * h);
        expect(l.up).toBeCloseTo(rise, 5);
      }
    }
    // Where the plain round ends and the lobe turns over into the crease (the settings' share of its half width)
    // the depth and the slope go on with no step.
    const seam = 0.5 - R.crease / 2;
    const [a, b] = [lobe(0, turnAt(seam - 1e-7)), lobe(0, turnAt(seam + 1e-7))];
    expect(a.inside).toBeCloseTo(b.inside, 7);
    expect(a.round).toBeCloseTo(b.round, 4);
    // The steepest lean of the glass: under 30 degrees, so no lobe hides its neighbour from a lens straight on.
    let steepest = 0;
    for (let i = 0; i <= 400; i += 1) steepest = Math.max(steepest, Math.abs(lobe(0, turnAt(i / 400)).round));
    expect(steepest).toBeCloseTo((2 * R.deep * R.count) / Math.PI, 2);
    expect((Math.atan(steepest) * 180) / Math.PI).toBeLessThan(30);
  });

  it('runs the same sums in the drawing', () => {
    const text = ballFragment();
    for (const line of [
      'vec3 ribLobe(vec3 unit, float count, vec2 is) {',
      'float waist = sqrt(max(1.0 - unit.y * unit.y, 0.0));',
      'float t = waist > 1e-6 ? fract(atan(-unit.z, unit.x) * count / 6.2831853) - 0.5 : 0.0;',
      'float s = 2.0 * abs(t);',
      'float fall = s < is.y ? s * s : is.y * is.y + is.y * (1.0 - is.y) - is.y * (1.0 - s) * (1.0 - s) / (1.0 - is.y);',
      'float slope = s < is.y ? 2.0 * s : 2.0 * is.y * (1.0 - s) / (1.0 - is.y);',
      // With the run-out given the crease and its two slopes carry the share kept (tests/world-ribs-ends.test.ts).
      'float deep = is.x * waist * keeps;',
      'return vec3(deep * fall / is.y, is.x * keeps * slope * sign(t) * count / (3.14159265 * is.y), is.x * (waist * fades - unit.y * keeps) * fall / is.y);',
      // The face leans by the two slopes, and a lobe narrower than a few pixels is drawn smooth.
      'vec3 leant = normalize(n + fine * (round * lobe.y + rise * lobe.z) / (1.0 - lobe.x));',
      'float fine = ribbed ? smoothstep(uRibs.z, uRibs.w, wide) : smoothstep(uQuiltFine.x, uQuiltFine.y, wide);',
      // The ribs are the glass's alone, and only of a ball that wears them: a shape's number over 0.
      'if (vWhat.x < 0.5 && abs(vShape.w) > 0.5) {',
      'bool ribbed = vShape.w > 0.0;',
      'vec3 lobe = ribbed ? ribLobe(unit, vShape.w, uRibs.xy) : quiltFace(unit, -vShape.w, uQuilt);',
    ]) expect(text.includes(line), line).toBe(true);
  });
});
