// The door that tells what of the tree stands between two points (src/world/tree/between.ts; kit/REQUESTS.md,
// row 97): the shoots with their needles and the wood that cross a tube or a cone, on any growth, with no drawing.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { firBetween, needleReach } from '../src/world/tree/between';
import { drawnTwigs } from '../src/world/tree/fraser';
import { growTree, LIMB_FLOATS, TWIG_FLOATS, type GrownTree } from '../src/world/tree/grow';

type P = [number, number, number];

/** The least distance from a point to the straight piece from a to b, and how far along the piece that is. */
function toPiece(p: P, a: P, b: P): { gap: number; t: number } {
  const e: P = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ee = e[0] * e[0] + e[1] * e[1] + e[2] * e[2];
  const t = ee > 0 ? Math.min(1, Math.max(0, ((p[0] - a[0]) * e[0] + (p[1] - a[1]) * e[1] + (p[2] - a[2]) * e[2]) / ee)) : 0;
  return { gap: Math.sqrt((p[0] - a[0] - e[0] * t) ** 2 + (p[1] - a[1] - e[1] * t) ** 2 + (p[2] - a[2] - e[2] * t) ** 2), t };
}

/** The same count the slow way: the tube's line walked in steps of a millimetre, each step against every piece. */
function slow(pieces: P[][], thick: number[][], from: P, to: P, r0: number, r1: number, pad: number): number[] {
  const length = Math.sqrt((to[0] - from[0]) ** 2 + (to[1] - from[1]) ** 2 + (to[2] - from[2]) ** 2);
  const steps = Math.max(1, Math.ceil(length / 0.001));
  const out: number[] = [];
  for (let i = 0; i < pieces.length; i += 1) {
    const [a, b] = pieces[i]!;
    for (let k = 0; k <= steps; k += 1) {
      const s = k / steps;
      const at: P = [from[0] + (to[0] - from[0]) * s, from[1] + (to[1] - from[1]) * s, from[2] + (to[2] - from[2]) * s];
      const near = toPiece(at, a!, b!);
      if (near.gap < r0 + (r1 - r0) * s + pad + thick[i]![0]! + (thick[i]![1]! - thick[i]![0]!) * near.t) {
        out.push(i);
        break;
      }
    }
  }
  return out;
}

describe('what of the fir stands between two points', () => {
  for (const real of [true, false]) {
    describe(real ? 'the real fir' : 'the stand-in growth', () => {
      let tree: GrownTree;
      let shoots: P[][];
      let wood: P[][];
      let woodThick: number[][];

      beforeAll(() => {
        setLook('fraser', real);
        tree = growTree('fraser', 6, config.seed);
        const twigs = real ? drawnTwigs(tree) : tree.twigs;
        shoots = [];
        for (let o = 0; o < twigs.length; o += TWIG_FLOATS) {
          const n = twigs[o + 6]!;
          shoots.push([[twigs[o]!, twigs[o + 1]!, twigs[o + 2]!], [twigs[o]! + twigs[o + 3]! * n, twigs[o + 1]! + twigs[o + 4]! * n, twigs[o + 2]! + twigs[o + 5]! * n]]);
        }
        wood = [];
        woodThick = [];
        for (let i = 0; i < tree.limbCount; i += 1) {
          const o = i * LIMB_FLOATS;
          wood.push([[tree.limbs[o]!, tree.limbs[o + 1]!, tree.limbs[o + 2]!], [tree.limbs[o + 3]!, tree.limbs[o + 4]!, tree.limbs[o + 5]!]]);
          woodThick.push([tree.limbs[o + 6]!, tree.limbs[o + 7]!]);
        }
      });
      afterAll(() => setLook('fraser', false));

      it('reaches a needle as far as the tree is drawn with', () => {
        expect(needleReach(tree)).toBe(real ? lookSettings.fraser.needleLength[1] : 0);
      });

      it('finds nothing out in the room and the trunk through the middle', () => {
        const out = firBetween(tree, [tree.reach + 0.5, 1, 0], [tree.reach + 1, 1, 0], 0.05);
        expect(out).toEqual({ shoots: 0, wood: 0, shootList: [], woodList: [] });
        const through = firBetween(tree, [-tree.reach - 0.3, tree.height * 0.4, 0], [tree.reach + 0.3, tree.height * 0.4, 0], 0.01, { list: true });
        expect(through.woodList).toContain(0);
        expect(through.shoots).toBeGreaterThan(0);
        expect(through.shootList.length).toBe(through.shoots);
        expect(through.woodList.length).toBe(through.wood);
        // The lists are in order and name each piece once.
        for (let i = 1; i < through.shootList.length; i += 1) expect(through.shootList[i]!).toBeGreaterThan(through.shootList[i - 1]!);
        // The counts alone are the same with no list asked.
        const counts = firBetween(tree, [-tree.reach - 0.3, tree.height * 0.4, 0], [tree.reach + 0.3, tree.height * 0.4, 0], 0.01);
        expect([counts.shoots, counts.wood, counts.shootList.length]).toEqual([through.shoots, through.wood, 0]);
      });

      it('counts what the slow way counts, in a tube and in a cone', () => {
        const zero = shoots.map(() => [0, 0]);
        const lines: { from: P; to: P; r0: number; r1: number }[] = [];
        // Lines out of the crown from a few hang points, as a ball is looked at, and one from a lens to a ball.
        for (let h = 5; h < tree.hangCount; h += Math.floor(tree.hangCount / 6)) {
          const o = h * (tree.hangs.length / tree.hangCount);
          const at: P = [tree.hangs[o]!, tree.hangs[o + 1]! - 0.04, tree.hangs[o + 2]!];
          const far = Math.sqrt(at[0] * at[0] + at[2] * at[2]);
          lines.push({ from: at, to: [at[0] + (at[0] / far) * 0.3, at[1], at[2] + (at[2] / far) * 0.3], r0: 0.025, r1: 0.025 });
          lines.push({ from: [at[0] + (at[0] / far) * 0.4, at[1] + 0.03, at[2] + (at[2] / far) * 0.4], to: at, r0: 0.004, r1: 0.034 });
        }
        expect(lines.length).toBeGreaterThanOrEqual(10);
        let seen = 0;
        for (const l of lines) {
          for (const needles of [needleReach(tree), 0.008]) {
            const got = firBetween(tree, l.from, l.to, l.r0, { radiusAtEnd: l.r1, needles, list: true });
            const wantShoots = slow(shoots, zero, l.from, l.to, l.r0, l.r1, needles).filter((i) => shoots[i]![0]!.some((v, k) => v !== shoots[i]![1]![k]));
            const wantWood = slow(wood, woodThick, l.from, l.to, l.r0, l.r1, 0);
            // The slow way steps by a millimetre, so it may miss a piece that only grazes the tube; it never finds one more.
            for (const i of wantShoots) expect(got.shootList, `shoot ${i}`).toContain(i);
            for (const i of wantWood) expect(got.woodList, `wood ${i}`).toContain(i);
            expect(got.shoots - wantShoots.length).toBeLessThanOrEqual(Math.max(1, Math.ceil(got.shoots * 0.05)));
            expect(got.wood - wantWood.length).toBeLessThanOrEqual(1);
            seen += got.shoots;
          }
        }
        expect(seen).toBeGreaterThan(0);
      });

      it('gives the same answer every time, and more with a wider tube or longer needles', () => {
        const from: P = [0.1, tree.height * 0.5, 0.1];
        const to: P = [tree.reach, tree.height * 0.5, tree.reach];
        const a = firBetween(tree, from, to, 0.02, { list: true });
        const b = firBetween(tree, from, to, 0.02, { list: true });
        expect(b).toEqual(a);
        expect(firBetween(tree, from, to, 0.05).shoots).toBeGreaterThanOrEqual(a.shoots);
        expect(firBetween(tree, from, to, 0.02, { needles: 0.05 }).shoots).toBeGreaterThanOrEqual(a.shoots);
        expect(firBetween(tree, from, to, 0.02, { radiusAtEnd: 0.06 }).shoots).toBeGreaterThanOrEqual(a.shoots);
      });
    });
  }
});
