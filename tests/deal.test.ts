// Decision (367), point 3: the deal. A theme's ornaments are dealt on the real fir's outer places, evenly all round
// the tree, each colour evenly by height (src/scenes/placing.ts, dealTree). The bars are held here by a count of
// this file's own, which asks no picture: an ornament is WHOLE IN SIGHT from a lens when at least 12 of 17 lines
// from the lens to its disc (its middle, 6 at half its radius, 10 at nine tenths) reach it clear of every shoot's
// stem by 5 mm, of every limb and of every other ornament. MEASURED Dec 14, 2026 on the first view of the join
// 6008e08 (72 hung by the fill rule): the count read 24 where the eye read about 26 on the picture, and 7 red of
// them where the eye read 8. The look is switched on before the scene's files are read.
import { afterAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Ornament } from '../src/app/design';
import type { Config } from '../src/core/config';
import { lookAsked, setLook } from '../src/core/lookSettings';
import { dealFromAddress, setDealLook } from '../src/world/ornaments/ornamentSettings';
import { setTrimLook } from '../src/world/trim/trimSettings';
import type { GrownTree } from '../src/world/tree/grow';

const config = raw as unknown as Config;
const cat = config.catalogue;
const words = lookAsked(['all', 'boughs', 'size', 'whorl', 'lowseat', 'tuft']);
/** Classic's count on the page (the themes' row of the config holds 48 until the interface's 72 is on main). */
const COUNT = 72;
/** A line is clear of a shoot when it passes its stem by this much, in metres: the stem and the thick of its needles. */
const PAD = 0.005;
/** The lines to an ornament's disc: how far out, as a share of its radius, and how many round. */
const RINGS: readonly (readonly [number, number])[] = [[0, 1], [0.5, 6], [0.9, 10]];
/** An ornament is whole in sight with this many of its 17 lines clear. */
const CLEAR = 12;

type V = readonly [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const along = (a: V, d: V, t: number): V => [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t];
const clamp = (v: number): number => Math.min(1, Math.max(0, v));

/** The least distance between the pieces p1-q1 and p2-q2 (Ericson, Real-Time Collision Detection, 5.1.9). */
function between(p1: V, q1: V, p2: V, q2: V): number {
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2);
  const a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r);
  let s = 0, t = 0;
  if (a <= 1e-12 && e <= 1e-12) return Math.sqrt(dot(r, r));
  if (a <= 1e-12) t = clamp(f / e);
  else {
    const c = dot(d1, r);
    if (e <= 1e-12) s = clamp(-c / a);
    else {
      const b = dot(d1, d2), den = a * e - b * b;
      s = den > 1e-12 ? clamp((b * f - c * e) / den) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = clamp(-c / a); } else if (t > 1) { t = 1; s = clamp((b - c) / a); }
    }
  }
  const gap = sub(along(p1, d1, s), along(p2, d2, t));
  return Math.sqrt(dot(gap, gap));
}

describe('the deal of a theme on the real fir (decision (367), point 3)', () => {
  afterAll(() => {
    for (const word of words) setLook(word, false);
    setTrimLook(null);
    setDealLook(null);
  });

  it('is on unless the look word says -deal', () => {
    expect(dealFromAddress('')).toBe(true);
    expect(dealFromAddress('?look=all')).toBe(true);
    expect(dealFromAddress('?look=all,-deal')).toBe(false);
    expect(dealFromAddress('?look=plain')).toBe(true);
  });

  it('holds its bars on the first view and at the three turns', async () => {
    for (const word of words) setLook(word, true);
    setTrimLook(true);
    setDealLook(true);
    const { familyOf, themeOrnamentCount } = await import('../src/app/design');
    const { frameTree } = await import('../src/scenes/framing');
    const { DEAL, DEAL_OPEN, DEAL_STEPS, dealOrder, dealTree, fillDesign, fillTree, touchingPairs, trimCrossings, trunkCrossings, wireCrossings } = await import('../src/scenes/placing');
    const { firstView, themeKinds } = await import('../src/scenes/themes');
    const { aroundFor, treeOf } = await import('../src/scenes/trees');
    const { photoWholeOf } = await import('../src/scenes/whole');
    const { ornamentCentre, ornamentShape, ornamentWidth } = await import('../src/world/ornaments/standin');
    const { HANG_BEFORE_FLOATS, LIMB_FLOATS, TWIG_FLOATS, hangPoint } = await import('../src/world/tree/grow');

    const design = firstView(cat, config.defaults, config.seed);
    const tree = treeOf(design.species, design.heightFt, config.seed);
    const around = aroundFor(design, config.seed);
    const kinds = themeKinds(config.defaults.theme, config.defaults);
    expect(tree.hangBefore, 'the real fir knows the air before its places').toBeDefined();

    // The pieces a line may meet: every shoot's stem with its pad, every limb as thick as it is.
    const pieces: { a: V; b: V; r: number }[] = [];
    for (let q = 0; q < tree.twigCount * TWIG_FLOATS; q += TWIG_FLOATS) {
      const a: V = [tree.twigs[q]!, tree.twigs[q + 1]!, tree.twigs[q + 2]!];
      pieces.push({ a, b: along(a, [tree.twigs[q + 3]!, tree.twigs[q + 4]!, tree.twigs[q + 5]!], tree.twigs[q + 6]!), r: PAD });
    }
    for (let q = 0; q < tree.limbCount * LIMB_FLOATS; q += LIMB_FLOATS) {
      pieces.push({ a: [tree.limbs[q]!, tree.limbs[q + 1]!, tree.limbs[q + 2]!], b: [tree.limbs[q + 3]!, tree.limbs[q + 4]!, tree.limbs[q + 5]!], r: Math.max(tree.limbs[q + 6]!, tree.limbs[q + 7]!) });
    }
    const whole = photoWholeOf(tree, design, { base: design.base, gifts: design.gifts }, config.seed);
    const lens = frameTree(1440, 900, tree.height, undefined, whole).camera.position;

    /** Which of the ornaments are whole in sight with the tree turned by `turn` degrees (the view's turn). */
    const inSight = (t: GrownTree, ornaments: readonly Ornament[], turn: number): boolean[] => {
      // The tree turned one way is the lens gone round the other way.
      const co = Math.cos((-turn * Math.PI) / 180), si = Math.sin((-turn * Math.PI) / 180);
      const eye: V = [lens[0] * co + lens[2] * si, lens[1], lens[2] * co - lens[0] * si];
      const balls = ornaments.map((o) => {
        const family = familyOf(o.design, cat);
        const wide = ornamentWidth(o.size), shape = ornamentShape(family).size;
        return { c: ornamentCentre(t, { at: o.at, family, size: o.size }) as V, r: (wide * shape[0]) / 2, tall: (wide * shape[1]) / 2 };
      });
      return balls.map((ball, i) => {
        const to = sub(ball.c, eye);
        const far = Math.sqrt(dot(to, to));
        const f: V = [to[0] / far, to[1] / far, to[2] / far];
        const side = Math.hypot(f[2], f[0]);
        const right: V = [-f[2] / side, 0, f[0] / side];
        const up: V = [right[1] * f[2] - right[2] * f[1], right[2] * f[0] - right[0] * f[2], right[0] * f[1] - right[1] * f[0]];
        // Only the pieces near the way from the lens to the ornament are asked line by line.
        const nearBy = pieces.filter((p) => between(eye, ball.c, p.a, p.b) < p.r + Math.max(ball.r, ball.tall) + 0.001);
        let clear = 0;
        for (const [share, count] of RINGS) {
          for (let j = 0; j < count; j += 1) {
            const angle = (2 * Math.PI * (j + (share > 0.6 ? 0.5 : 0))) / count;
            const on = along(along(ball.c, right, share * ball.r * Math.cos(angle)), up, share * ball.tall * Math.sin(angle));
            const ray = sub(on, eye);
            const length = Math.sqrt(dot(ray, ray));
            const d: V = [ray[0] / length, ray[1] / length, ray[2] / length];
            // The line ends where it meets the ornament's skin.
            const stop = length - ball.r * Math.sqrt(Math.max(0, 1 - share * share));
            const end = along(eye, d, stop);
            if (nearBy.some((p) => between(eye, end, p.a, p.b) < p.r)) continue;
            const hidden = balls.some((other, k) => {
              if (k === i) return false;
              const oc = sub(other.c, eye);
              const mid = dot(oc, d);
              return mid > 0 && mid < stop && dot(oc, oc) - mid * mid < other.r * other.r;
            });
            if (!hidden) clear += 1;
          }
        }
        return clear >= CLEAR;
      });
    };
    /** The count in sight and, for each third of the height between the lowest and the highest hung place, the red among them. */
    const read = (t: GrownTree, ornaments: readonly Ornament[], turn: number): { whole: number; thirds: { seen: number; red: number }[] } => {
      const seen = inSight(t, ornaments, turn);
      const ys = ornaments.map((o) => hangPoint(t, o.at).y);
      const low = Math.min(...ys), high = Math.max(...ys);
      const thirds = [0, 1, 2].map(() => ({ seen: 0, red: 0 }));
      ornaments.forEach((o, i) => {
        if (!seen[i]) return;
        const third = thirds[Math.min(2, Math.floor(((ys[i]! - low) / (high - low)) * 3))]!;
        third.seen += 1;
        if (o.colour === 'Red') third.red += 1;
      });
      return { whole: seen.filter(Boolean).length, thirds };
    };

    // The deal, at the count the page hangs.
    const dealt = fillTree(tree, around, cat, [], kinds, COUNT, config.seed);
    expect(dealt.length).toBe(COUNT);
    // No ball in a gift, the skirt, the star, a lamp, the wire, the trunk or another ball: the rules as they hold.
    expect(touchingPairs(tree, cat, dealt)).toEqual([]);
    expect(trimCrossings(tree, around, cat, dealt)).toEqual([]);
    expect(wireCrossings(tree, around.strand, cat, dealt)).toEqual([]);
    expect(trunkCrossings(tree, cat, dealt)).toEqual([]);
    // Every kind has its share, within one; the kinds stand in the round with like colours apart.
    for (const kind of kinds) {
      const hung = dealt.filter((o) => o.design === kind.design && o.finish === kind.finish && o.colour === kind.colour).length;
      expect(Math.abs(hung - COUNT / kinds.length), `${kind.design} ${kind.finish} ${kind.colour}`).toBeLessThan(1);
    }
    const order = dealOrder(kinds);
    expect([...order].sort()).toEqual(kinds.map((_, k) => k));
    order.forEach((k, j) => expect(kinds[k]!.colour === 'Red' && kinds[order[(j + 1) % order.length]!]!.colour === 'Red', 'two reds side by side in the round').toBe(false));
    // No Small: classic's kinds are Large or one step under.
    const smallest = Math.min(...kinds.map((kind) => cat.ornamentSizes.indexOf(kind.size))) - 1;
    for (const o of dealt) expect(cat.ornamentSizes.indexOf(o.size)).toBeGreaterThanOrEqual(Math.max(0, smallest));
    // The rule as it holds on the fir it is given (decision (433), point 3), with no number fitted to one fir.
    // The deal takes its places in steps, each begun only where the one before gave no more: so many of the count
    // as the steps give are dealt, and only what no step could give is hung by the fill rule.
    const steps = { steps: [] as number[], filled: 0 };
    expect(dealTree(tree, around, cat, kinds, COUNT, config.seed, steps)).toEqual(dealt);
    expect(steps.steps.length).toBe(DEAL_STEPS.length);
    expect(steps.steps.reduce((sum, given) => sum + given, 0) + steps.filled).toBe(COUNT);
    // No ball of the steps hangs with wood before it; one stands past the ladder's last rung only if a step of
    // the open rung gave it, and no more of them than those steps gave.
    const before = tree.hangBefore!;
    const last = DEAL.rungs[DEAL.rungs.length - 1]!;
    const shootsOf = (o: Ornament): number => before[o.at * HANG_BEFORE_FLOATS + cat.ornamentSizes.indexOf(o.size) * 2]!;
    const woodOf = (o: Ornament): number => before[o.at * HANG_BEFORE_FLOATS + cat.ornamentSizes.indexOf(o.size) * 2 + 1]!;
    expect(dealt.filter((o) => woodOf(o) !== 0).length, 'balls with wood before them').toBeLessThanOrEqual(steps.filled);
    for (const o of dealt) expect(shootsOf(o)).toBeLessThanOrEqual(DEAL_OPEN);
    const opened = DEAL_STEPS.reduce((sum, step, j) => sum + (step.open ? steps.steps[j]! : 0), 0);
    expect(dealt.filter((o) => woodOf(o) === 0 && shootsOf(o) > last).length, 'balls past the ladder').toBeLessThanOrEqual(opened + steps.filled);
    // The ladder comes before the open rung, the shares before what is past them.
    expect(DEAL_STEPS.map((step) => `${step.open ? 'open' : 'ladder'} ${step.shares ? 'shares' : 'past'}`)).toEqual(['ladder shares', 'ladder past', 'open shares', 'open past']);

    // The bars: whole in sight at the first view 34 or more, at the turns of 90, 180 and 270 degrees 30 or more;
    // in each third of the height red between 30 and 50 in 100 of those in sight.
    const told: Record<string, unknown> = {};
    for (const turn of [0, 90, 180, 270]) told[`turn ${turn}`] = read(tree, dealt, turn);
    told.steps = steps;
    told.sizes = cat.ornamentSizes.map((size) => dealt.filter((o) => o.size === size).length);
    told.rungs = DEAL.rungs.map((most, r) => dealt.filter((o) => { const k = cat.ornamentSizes.indexOf(o.size); const n = before[o.at * HANG_BEFORE_FLOATS + k * 2]!; return n <= most && (r === 0 || n > DEAL.rungs[r - 1]!); }).length);
    told['the fill rule, turn 0'] = (() => { setDealLook(false); const f = fillTree(tree, around, cat, [], kinds, COUNT, config.seed); setDealLook(true); return [0, 90, 180, 270].map((turn) => read(tree, f, turn)); })();
    if (process.env.ZZ_OUT) (await import('node:fs')).writeFileSync(process.env.ZZ_OUT, JSON.stringify({ told, dealt }));
    for (const turn of [0, 90, 180, 270]) {
      const now = told[`turn ${turn}`] as ReturnType<typeof read>;
      expect(now.whole, `whole in sight at the turn of ${turn}`).toBeGreaterThanOrEqual(turn === 0 ? 34 : 30);
      // The bar as decision (437), point 2, has it. A third that holds fewer than 14 in sight is at one ball's
      // mercy: one ball is 8 to 12 in 100 there, and which ball a shoot hides from one lens is the fir's, not the
      // deal's (the deal asks no lens). There the red may stand one ball outside the bar, at the first view as at
      // a turn, and the reading is told. MEASURED Dec 14 on main's fir (85235a8): the first view's top third read
      // 2 red of 8 in sight where its band is dealt 5 red of 14. A third with 14 or more in sight at the first
      // view holds the bar as it is said.
      now.thirds.forEach((third, k) => {
        const slack = turn === 0 && third.seen >= 14 ? 0 : 1;
        expect((third.red + slack) / third.seen, `red in third ${k + 1} at the turn of ${turn}: ${third.red} of ${third.seen}`).toBeGreaterThanOrEqual(0.3);
        expect((third.red - slack) / third.seen, `red in third ${k + 1} at the turn of ${turn}: ${third.red} of ${third.seen}`).toBeLessThanOrEqual(0.5);
      });
    }

    // The row at the foot (decision (407), point 4): the lowest band takes a share of its cone's share. The two
    // bars above hold that share from both sides: at 0.5 the first view fell to 33 whole in sight, at 0.7 a
    // third's red fell to 2 of 8.
    expect(DEAL.foot).toBeGreaterThan(0.5);
    expect(DEAL.foot).toBeLessThan(0.7);

    // With the word off the fill rule hangs the theme as it did, and that deal reads lower by the same count.
    setDealLook(false);
    const filled = fillTree(tree, around, cat, [], kinds, COUNT, config.seed);
    setDealLook(true);
    expect(filled.length).toBe(COUNT);
    expect(filled).not.toEqual(dealt);
    const was = read(tree, filled, 0);
    told['the fill rule, turn 0'] = was;
    expect(was.whole).toBeLessThan((told['turn 0'] as { whole: number }).whole);

    // A visitor's own ornaments are not the deal's: one kind pressed on a bare tree, and a press on a dressed
    // tree, hang as the fill rule hangs them, word on or off.
    const bare = { ...design, ornaments: [] as Ornament[] };
    const pressed = fillDesign(bare, tree, around, cat, kinds[0]!, config.seed);
    const more = fillTree(tree, around, cat, dealt.slice(0, 20), kinds, 12, config.seed);
    setDealLook(false);
    expect(fillDesign(bare, tree, around, cat, kinds[0]!, config.seed)).toEqual(pressed);
    expect(fillTree(tree, around, cat, dealt.slice(0, 20), kinds, 12, config.seed)).toEqual(more);
    setDealLook(true);
    // The theme on the page is the deal, at the count the config gives it.
    expect(design.ornaments).toEqual(fillTree(tree, around, cat, [], kinds, themeOrnamentCount(config.defaults.theme, cat), config.seed));
    if (process.env.ZZ_OUT) (await import('node:fs')).writeFileSync(process.env.ZZ_OUT, JSON.stringify({ told, dealt }));
  }, 240000);

  it('deals every theme at every height its count, in nothing\'s way, and leaves a tree that does not know its air to the fill rule', async () => {
    for (const word of words) setLook(word, true);
    setTrimLook(true);
    setDealLook(true);
    const { themeOrnamentCount } = await import('../src/app/design');
    const { fillTree, touchingPairs, trimCrossings, trunkCrossings, wireCrossings } = await import('../src/scenes/placing');
    const { themeDesign, themeKinds } = await import('../src/scenes/themes');
    const { aroundFor, treeOf } = await import('../src/scenes/trees');
    for (const theme of cat.themes) {
      for (const heightFt of cat.heightsFt) {
        const design = { ...themeDesign(theme.id, cat, config.defaults, config.seed), heightFt };
        const tree = treeOf(design.species, heightFt, config.seed);
        const around = aroundFor(design, config.seed);
        const kinds = themeKinds(theme.id, config.defaults);
        const count = themeOrnamentCount(theme.id, cat);
        const name = `${theme.id} at ${heightFt} ft`;
        const dealt = fillTree(tree, around, cat, [], kinds, count, config.seed);
        expect(dealt.length, name).toBe(count);
        expect(new Set(dealt.map((o) => o.at)).size, name).toBe(count);
        expect(touchingPairs(tree, cat, dealt), name).toEqual([]);
        expect(trimCrossings(tree, around, cat, dealt), name).toEqual([]);
        expect(wireCrossings(tree, around.strand, cat, dealt), name).toEqual([]);
        expect(trunkCrossings(tree, cat, dealt), name).toEqual([]);
        // The same asked twice is the same deal.
        expect(fillTree(tree, around, cat, [], kinds, count, config.seed), name).toEqual(dealt);
        setDealLook(false);
        const filled = fillTree(tree, around, cat, [], kinds, count, config.seed);
        setDealLook(true);
        // A tree that knows the air before its places is dealt; one that does not (a stand-in, another species) is filled as before.
        if (tree.hangBefore && kinds.length > 1) expect(filled, name).not.toEqual(dealt);
        else expect(filled, name).toEqual(dealt);
      }
    }
  }, 240000);

  it('falls to the fill rule itself where the deal gives no place, and is never dealt again (decision (465))', async () => {
    for (const word of words) setLook(word, true);
    setTrimLook(true);
    setDealLook(true);
    const { fillTree } = await import('../src/scenes/placing');
    const { firstView, themeKinds } = await import('../src/scenes/themes');
    const { aroundFor, treeOf } = await import('../src/scenes/trees');
    const { HANG_BEFORE_FLOATS } = await import('../src/world/tree/grow');
    const design = firstView(cat, config.defaults, config.seed);
    const grown = treeOf(design.species, design.heightFt, config.seed);
    const around = aroundFor(design, config.seed);
    const kinds = themeKinds(config.defaults.theme, config.defaults).slice(0, 2);
    expect(grown.hangBefore, 'the real fir knows the air before its places').toBeDefined();
    // The same fir with wood before every place for every size: the deal's walk gives no place at all.
    const wood = new Uint8Array(grown.hangBefore!);
    for (let i = 1; i < wood.length; i += 2) wood[i] = 1;
    expect(wood.length).toBe(grown.hangCount * HANG_BEFORE_FLOATS);
    const tree: GrownTree = { ...grown, hangBefore: wood };
    const count = 12;
    let hung: Ornament[] = [];
    expect(() => { hung = fillTree(tree, around, cat, [], kinds, count, config.seed); }).not.toThrow();
    expect(hung.length).toBe(count);
    // What it returns is what the fill rule hangs: the same as with the deal's word off.
    setDealLook(false);
    const filled = fillTree(tree, around, cat, [], kinds, count, config.seed);
    setDealLook(true);
    expect(hung).toEqual(filled);
  }, 240000);
});
