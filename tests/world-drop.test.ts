// The drop of the design Teardrop (src/world/ornaments/balls.ts, ornamentSettings.drop): the outline's own sums,
// held against the text the drawing runs and against the shape they claim. No picture is drawn here.
import { describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { ballRows, ballVertex, capWidth, dropIs, dropOutline, glassHalf, isDrop, SHAPE_DROP, shapeCode } from '../src/world/ornaments/balls';
import { ornamentSettings } from '../src/world/ornaments/ornamentSettings';
import { ORNAMENT_SHAPES, ORNAMENT_WIDTH } from '../src/world/ornaments/standin';

const D = ornamentSettings.drop;
const [wide, mid, turn] = dropIs();
/** The glass's top half width in half heights of the drop, for a size. */
const topOf = (size: string): number => (D.neck * (capWidth('Teardrop', size) / 2)) / glassHalf('Teardrop', ORNAMENT_WIDTH[size]!);
const at = (y: number, size = 'Medium') => dropOutline(y, wide, mid, turn, topOf(size));

describe('the drop of the teardrop', () => {
  it('holds the numbers read off O3: a drop 1.3 for 0.9 of its size, widest 61 per cent of the way down, with the ball\'s own cap', () => {
    expect(D).toEqual({ designs: ['Teardrop'], wide: 0.9, tall: 1.3, waist: 0.61, turn: 0.54, neck: 0.85 });
    // O3's drop is 1.45 of its own width tall, and 3.1 of its cap's width across: a Medium ball's cap on a Medium drop.
    expect(D.tall / D.wide).toBeCloseTo(1.444, 3);
    expect((ORNAMENT_WIDTH.Medium! * D.wide) / ornamentSettings.cap.width.Medium!).toBeCloseTo(3.09, 2);
    // The cap's width follows the glass at every size (the lead's ruling of 1:49 PM MT, Dec 13): each drop is as many
    // cap widths across as the Medium one, which keeps the Medium ball's cap to the last bit. A ball keeps its own.
    for (const size of ['Small', 'Medium', 'Large']) expect((ORNAMENT_WIDTH[size]! * D.wide) / capWidth('Teardrop', size), size).toBeCloseTo(3.0923, 4);
    expect(capWidth('Teardrop', 'Medium')).toBe(ornamentSettings.cap.width.Medium);
    expect([capWidth('Teardrop', 'Small'), capWidth('Teardrop', 'Large')].map((w) => Math.round(w * 1e5) / 100)).toEqual([14.55, 26.19]);
    for (const size of ['Small', 'Medium', 'Large']) for (const design of [null, undefined, 'Ribbed', 'Quilted']) expect(capWidth(design, size)).toBe(ornamentSettings.cap.width[size]);
    // What the drawing reads: half the width and the widest place, in half heights; the turn; the neck in cap radii.
    expect(dropIs().map((n) => +n.toFixed(6))).toEqual([+(0.9 / 1.3).toFixed(6), -0.22, 0.54, 0.85]);
    // The designs of this shape, and no other: a drop is of the catalogue's shaped family.
    expect([isDrop('Teardrop'), isDrop('Ribbed'), isDrop('Spire'), isDrop(null), isDrop(undefined)]).toEqual([true, false, false, false, false]);
    expect((config.catalogue.ornamentFamilies as { id: string; designs: string[] }[]).find((f) => f.designs.includes('Teardrop'))!.id).toBe('shaped');
    // Half the glass's height is what a placed ball's radius holds: a ball's radius, half a drop's height.
    expect(glassHalf('Teardrop', 0.067)).toBeCloseTo(0.04355, 9);
    expect([glassHalf(null, 0.067), glassHalf('Ribbed', 0.067), glassHalf(undefined, 0.05)]).toEqual([0.0335, 0.0335, 0.025]);
  });

  it('runs from its top under the cap, as wide there as the cap\'s neck, out to its widest place and round to its foot', () => {
    for (const size of ['Small', 'Medium', 'Large']) {
      const top = at(1, size);
      expect(top.high).toBeCloseTo(1, 12);
      expect(top.out).toBeCloseTo(topOf(size), 12);
      // The top is narrower than the cap, which rests over it, and wider than the cap's own neck of glass.
      const capRadius = capWidth('Teardrop', size) / 2 / glassHalf('Teardrop', ORNAMENT_WIDTH[size]!);
      expect(top.out).toBeLessThan(capRadius);
      expect(top.out).toBeGreaterThan(ornamentSettings.cap.neck * capRadius);
      const widest = at(0, size);
      expect(widest.out).toBeCloseTo(wide, 12);
      expect(widest.high).toBeCloseTo(mid, 12);
      expect([widest.faceOut, widest.faceUp]).toEqual([1, 0]);
      const foot = at(-1, size);
      expect(foot.out).toBe(0);
      expect(foot.high).toBeCloseTo(-1, 12);
      expect([foot.faceOut, foot.faceUp]).toEqual([0, -1]);
      // From the top down it only widens to the widest place and only narrows from there; it is nowhere hollow:
      // the glass faces more and more upward from the widest place to where its straight run begins, then as it did.
      let before = top;
      for (let i = 1; i <= 400; i += 1) {
        const y = 1 - i / 200;
        const now = at(y, size);
        expect(now.high).toBeLessThan(before.high);
        if (y >= 0) expect(now.out).toBeGreaterThan(before.out);
        else expect(now.out).toBeLessThan(before.out);
        expect(now.faceUp).toBeLessThanOrEqual(before.faceUp + 1e-12);
        expect(now.out).toBeLessThanOrEqual(wide + 1e-12);
        // The ball that is as tall as the drop holds all of it but the rim under the cap, which stands no
        // farther out than the cap's own rim does: what bounds a ball and its cap bounds a drop and its cap.
        if (y <= 0.9) expect(now.out * now.out + now.high * now.high).toBeLessThanOrEqual(1 + 1e-12);
        expect(now.out * now.out + now.high * now.high).toBeLessThan(1 + capRadius * capRadius);
        before = now;
      }
      // The straight run: from the share of the shoulder the settings name up to the top, one slope.
      const lean = at(turn + 1e-9, size);
      for (const y of [0.6, 0.75, 0.9, 1]) {
        expect(at(y, size).faceUp).toBeCloseTo(lean.faceUp, 9);
        expect(at(y, size).faceOut).toBeCloseTo(lean.faceOut, 9);
      }
    }
    // A Medium drop's straight run leans in by 29.4 degrees from upright; O3's by about 28.5, read off the picture.
    const leans = (Math.atan2(at(0.8).faceUp, at(0.8).faceOut) * 180) / Math.PI;
    expect(leans).toBeCloseTo(29.4, 1);
  });

  it('tells the way the glass faces by its own outline, with no step at the widest place or where the turn ends', () => {
    const h = 1e-6;
    for (const size of ['Small', 'Medium', 'Large']) {
      for (const y of [-0.98, -0.7, -0.3, -0.05, 0.05, 0.2, 0.4, 0.53, 0.55, 0.8, 0.97]) {
        const [a, b, now] = [at(y - h, size), at(y + h, size), at(y, size)];
        // The outline's own run there, and the face square to it, pointing out.
        const run = [b.out - a.out, b.high - a.high];
        const len = Math.hypot(run[0]!, run[1]!);
        expect((now.faceOut * run[0]! + now.faceUp * run[1]!) / len).toBeCloseTo(0, 5);
        expect(now.faceOut * run[1]! - now.faceUp * run[0]!).toBeGreaterThan(0);
        expect(Math.hypot(now.faceOut, now.faceUp)).toBeCloseTo(1, 12);
      }
      for (const seam of [0, turn]) {
        const [a, b] = [at(seam - 1e-7, size), at(seam + 1e-7, size)];
        expect(a.out).toBeCloseTo(b.out, 6);
        expect(a.high).toBeCloseTo(b.high, 6);
        expect(a.faceOut).toBeCloseTo(b.faceOut, 5);
        expect(a.faceUp).toBeCloseTo(b.faceUp, 5);
      }
    }
  });

  it('is shorter than its stand-in and no wider than the room the placing rule keeps for it', () => {
    // The stand-in of the shaped family: 0.8 of the size across, 1.5 tall. The room: one width across.
    expect(ORNAMENT_SHAPES.shaped!.size).toEqual([0.8, 1.5, 0.8]);
    expect(D.tall).toBeLessThan(ORNAMENT_SHAPES.shaped!.size[1]);
    expect(D.wide).toBeLessThanOrEqual(1);
  });

  it('tells the drawing a drop by a number over every count of ribs, and costs no corner of its own', () => {
    expect(SHAPE_DROP).toBe(1000);
    expect(SHAPE_DROP).toBeGreaterThan(ornamentSettings.ribs.count);
    const ball = { centre: [0, 0, 0] as const, radius: 0.04355, capRadius: 0.00975, plainCap: false, colour: [1, 0, 0] as const, stem: null, seed: 3 };
    expect(shapeCode({ drop: true })).toBe(1000);
    expect([shapeCode({}), shapeCode({ ribbed: true }), shapeCode({ quilted: true })]).toEqual([0, ornamentSettings.ribs.count, -ornamentSettings.quilt.count]);
    expect(ballRows([{ ...ball, drop: true }])[23]).toBe(1000);
    expect(ballRows([ball])[23]).toBe(0);
  });

  it('runs the same sums in the drawing', () => {
    const text = ballVertex();
    for (const line of [
      'vec4 dropOutline(float y, vec4 is) {',
      'if (y <= 0.0) {',
      'float deep = 1.0 + is.y;',
      'float waist = sqrt(max(1.0 - y * y, 0.0));',
      'return vec4(is.x * waist, is.y + deep * y, normalize(vec2(waist / is.x, y / deep)));',
      'float tall = 1.0 - is.y;',
      'float x = min(y / is.z, 1.0);',
      'float run = -1.0 / (1.0 - 0.5 * is.z);',
      'float fallen = y < is.z ? is.z * x * x * x * (1.0 - 0.5 * x) : 0.5 * is.z + (y - is.z);',
      'float slope = run * x * x * (3.0 - 2.0 * x);',
      'float reach = is.x - is.w;',
      'return vec4(is.w + reach * (1.0 + run * fallen), is.y + tall * y, normalize(vec2(1.0, -reach * slope / tall)));',
      // A drop is told by its number; its top's half width is the cap's own, in half heights of this drop.
      'bool drop = shape > 999.5;',
      'vec4 o = dropOutline(position.y, vec4(uDrop.xyz, uDrop.w * c.x / a.w));',
      // Only the glass's own corners are moved: the neck's stand in the cap.
      'if (mat < 0.5 && drop && dot(capPos, capPos) < 1e-12) {',
      'q = vec3(round.x * o.x, o.y, round.y * o.x);',
      'n = normalize(vec3(round.x * o.z, o.w, round.y * o.z));',
      // The glass's own drawing reads a drop as smooth, and a ball's corners stay where they were.
      'vShape = vec4(normalize(mat3(modelMatrix) * vec3(0.0, 1.0, 0.0)), drop ? 0.0 : shape);',
      'vec3 q = position;',
      'vec3 p = q * (a.w * drawnIn) + cp * c.x;',
    ]) expect(text.includes(line), line).toBe(true);
  });
});
