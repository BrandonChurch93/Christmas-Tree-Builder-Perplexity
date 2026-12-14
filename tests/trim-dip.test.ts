// How Swag's crystal beads hang (src/world/trim/beadDip.ts, decision (102)): one string wound aslant, each pass in
// front one broad dip between two rests, on the boughs. Spiral and Cascade keep their places.
import { afterEach, describe, expect, it } from 'vitest';
import { setLook } from '../src/core/lookSettings';
import { drawnTwigs } from '../src/world/tree/fraser';
import { growTree, reachAt, TWIG_FLOATS, type GrownTree } from '../src/world/tree/grow';
import { dipLine } from '../src/world/trim/beadDip';
import { beadRest, laidAsked, restedBeads, type Crown } from '../src/world/trim/beadRest';
import { beadKinds, beadRuns } from '../src/world/trim/beadShape';
import { GARLAND_FLOATS, garlandPiece, layNamedGarland } from '../src/world/trim/standin';
import { trimSettings } from '../src/world/trim/trimSettings';

const B = trimSettings.beads;
const R = B.rest;
const PIECE = garlandPiece('Crystal Beads');
const STEP = PIECE.size[0] + PIECE.gap;
const DRAPES = ['Spiral', 'Swag', 'Cascade'] as const;

function sum(a: Float32Array): number {
  let h = 2166136261;
  const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  for (let i = 0; i < bytes.length; i += 1) h = Math.imul(h ^ bytes[i]!, 16777619) >>> 0;
  return h;
}

function toShoots(twigs: Float32Array, x: number, y: number, z: number): number {
  let best = Infinity;
  for (let o = 0; o + TWIG_FLOATS <= twigs.length; o += TWIG_FLOATS) {
    const ax = x - twigs[o]!;
    const ay = y - twigs[o + 1]!;
    const az = z - twigs[o + 2]!;
    const u = Math.min(twigs[o + 6]!, Math.max(0, ax * twigs[o + 3]! + ay * twigs[o + 4]! + az * twigs[o + 5]!));
    best = Math.min(best, Math.hypot(ax - twigs[o + 3]! * u, ay - twigs[o + 4]! * u, az - twigs[o + 5]! * u));
  }
  return best;
}

/** A tree's garland on the pieces laid for a drape, hung in dips (`dipped`) or resting as the pieces lie; `boughs` false keeps the dipped thread to the outline. */
function hang(tree: GrownTree, drape: string, rows: number, dipped: boolean, boughs = true) {
  const run = laidAsked(tree, 'Crystal Beads', drape, rows);
  const runs = beadRuns(run, STEP);
  const kinds = beadKinds(runs, run.count);
  const twigs = drawnTwigs(tree);
  const crown: Crown = { reach: (y) => reachAt(tree, y), floor: tree.lowest };
  const rest = beadRest(run, runs, kinds, twigs, crown, false, dipped, boughs);
  return { run, runs, kinds, twigs, rest };
}

describe('which drape hangs in dips', () => {
  it('Swag\'s beads stand on one string wound aslant, the pieces laid for Spiral with the same rows, and hang in dips', () => {
    // On the fir with its own shoots the thread is drawn in to the boughs; on a tree whose shoots are stand-ins
    // (the fir drawn as one, and the other three) it keeps to the outline between its rests.
    for (const [species, ft, rows, real] of [['fraser', 7.5, 5, false], ['noble', 6, 3, false], ['fraser', 7.5, 5, true]] as const) {
      setLook('fraser', real);
      const tree = growTree(species, ft, 20261210);
      const rings = laidAsked(tree, 'Crystal Beads', 'Swag', rows);
      expect(rings.drape).toBe('Swag');
      expect(rings.rows).toBe(rows);
      const made = restedBeads(tree, rings, STEP);
      const aslant = laidAsked(tree, 'Crystal Beads', 'Spiral', rows);
      expect(made.hung, species).toBe(true);
      expect(made.run.count, species).toBe(aslant.count);
      expect(sum(made.run.pieces), species).toBe(sum(aslant.pieces));
      expect(made.runs.length, species).toBe(1);
      expect(made.runs[0]!.closed, species).toBe(false);
      expect(made.rest.rests, species).toBe(rows * 2 + 2);
      expect(sum(made.rest.places), species).toBe(sum(hang(tree, 'Spiral', rows, true, real).rest.places));
      expect(sum(made.rest.places) === sum(hang(tree, 'Spiral', rows, true, !real).rest.places), species).toBe(false);
      // The rings themselves are not moved: the stand-in, the fingerprint and the count of the laid pieces read them as before.
      expect(sum(rings.pieces), species).toBe(sum(laidAsked(tree, 'Crystal Beads', 'Swag', rows).pieces));
    }
    setLook('fraser', false);
  });

  it('Spiral and Cascade stand on their own laid pieces and hang in no dip: their places are the ones the rest alone gives', () => {
    for (const [species, ft] of [['fraser', 7.5], ['noble', 6]] as const) {
      const tree = growTree(species, ft, 20261210);
      for (const drape of ['Spiral', 'Cascade'] as const) {
        const run = laidAsked(tree, 'Crystal Beads', drape, 5);
        const made = restedBeads(tree, run, STEP);
        expect(made.hung, `${species} ${drape}`).toBe(false);
        expect(made.run, `${species} ${drape}`).toBe(run);
        expect(sum(made.rest.places), `${species} ${drape}`).toBe(sum(hang(tree, drape, 5, false).rest.places));
      }
    }
  });

  it('a garland that does not say its drape rests on its own pieces, as a laid garland did before', () => {
    const tree = growTree('fraser', 7.5, 20261210);
    const rings = laidAsked(tree, 'Crystal Beads', 'Swag', 5);
    const made = restedBeads(tree, { pieces: rings.pieces, count: rings.count }, STEP);
    expect(made.hung).toBe(false);
    expect(sum(made.rest.places)).toBe(sum(hang(tree, 'Swag', 5, false).rest.places));
  });

  it('the drape and the rows are the asker\'s own words, beside the stand-in\'s laying: the same pieces, the rows rounded and never under one', () => {
    const tree = growTree('fraser', 7.5, 20261210);
    const plain = layNamedGarland(tree, 'Crystal Beads', 'Swag', 5);
    // The stand-in's run holds neither (its file keeps the bytes on the parts register's record).
    expect('drape' in plain || 'rows' in plain).toBe(false);
    const asked = laidAsked(tree, 'Crystal Beads', 'Swag', 5);
    expect(asked.count).toBe(plain.count);
    expect(sum(asked.pieces)).toBe(sum(plain.pieces));
    for (const [rows, counted] of [[5, 5], [4.6, 5], [4.4, 4], [0, 1], [-3, 1], [Number.NaN, 1], [Number.POSITIVE_INFINITY, 1]] as const) {
      const laid = laidAsked(tree, 'Crystal Beads', 'Swag', rows);
      expect(laid.drape).toBe('Swag');
      expect(laid.rows, `${rows}`).toBe(counted);
      // The rows it says are the rows the stand-in laid: a level ring a row.
      expect(laid.count, `${rows}`).toBe(layNamedGarland(tree, 'Crystal Beads', 'Swag', counted).count);
    }
    // Asked with the plain run, a Swag rests on its own rings; asked with the words beside it, it hangs.
    expect(restedBeads(tree, plain, STEP).hung).toBe(false);
    expect(restedBeads(tree, asked, STEP).hung).toBe(true);
  });

  it('asked on rings or on a Cascade\'s strands, the dips move no place: such lengths are closed or are not wound round the trunk', () => {
    for (const [species, ft] of [['fraser', 7.5], ['noble', 6]] as const) {
      const tree = growTree(species, ft, 20261210);
      for (const drape of ['Swag', 'Cascade'] as const) {
        const off = hang(tree, drape, 5, false);
        const on = hang(tree, drape, 5, true);
        expect(sum(on.rest.places), `${species} ${drape}`).toBe(sum(off.rest.places));
        expect(on.rest.rests, `${species} ${drape}`).toBe(off.rest.rests);
        expect(on.rest.sag, `${species} ${drape}`).toBe(off.rest.sag);
      }
    }
  });

  it('keeps Swag\'s places apart from Spiral\'s of the same rows, and makes each once', () => {
    const tree = growTree('fraser', 7.5, 20261210);
    const spiral = restedBeads(tree, laidAsked(tree, 'Crystal Beads', 'Spiral', 5), STEP);
    const swag = restedBeads(tree, laidAsked(tree, 'Crystal Beads', 'Swag', 5), STEP);
    expect(swag).not.toBe(spiral);
    expect(sum(swag.rest.places)).not.toBe(sum(spiral.rest.places));
    expect(restedBeads(tree, laidAsked(tree, 'Crystal Beads', 'Swag', 5), STEP)).toBe(swag);
    expect(restedBeads(tree, laidAsked(tree, 'Crystal Beads', 'Spiral', 5), STEP)).toBe(spiral);
  });
});

describe('the string wound aslant, each pass one broad dip', () => {
  const trees: { name: string; tree: GrownTree; rows: number }[] = [];
  for (const [species, ft, rows] of [['fraser', 7.5, 5], ['spruce', 7.5, 7], ['noble', 6, 3]] as const) trees.push({ name: `${species} ${ft} ft, ${rows} rows`, tree: growTree(species, ft, 20261210), rows });
  const hung = trees.map((t) => ({ ...t, ...hang(t.tree, 'Spiral', t.rows, true) }));
  const apart = (p: Float32Array, i: number, j: number): number => Math.hypot(p[i * 3]! - p[j * 3]!, p[i * 3 + 1]! - p[j * 3 + 1]!, p[i * 3 + 2]! - p[j * 3 + 2]!);

  it('moves no laid piece, keeps their count and their one open length, and rests twice a round and at its two ends', () => {
    for (const { name, tree, rows, run, runs, rest } of hung) {
      const again = laidAsked(tree, 'Crystal Beads', 'Spiral', rows);
      expect(sum(run.pieces), name).toBe(sum(again.pieces));
      expect(runs.length, name).toBe(1);
      expect(runs[0]!.closed, name).toBe(false);
      expect(rest.places.length, name).toBe(run.count * 3);
      expect(rest.rests, name).toBe(rows * 2 + 2);
      expect(rest.held, name).toBe(0);
    }
  });

  it('goes on round the trunk the way the pieces do, every bead of it', () => {
    for (const { name, run, rest } of hung) {
      for (let k = 0; k + 1 < run.count; k += 1) {
        const o = k * GARLAND_FLOATS;
        const was = run.pieces[o]! * run.pieces[o + GARLAND_FLOATS + 2]! - run.pieces[o + 2]! * run.pieces[o + GARLAND_FLOATS]!;
        const is = rest.places[k * 3]! * rest.places[k * 3 + 5]! - rest.places[k * 3 + 2]! * rest.places[k * 3 + 3]!;
        expect(is * was, `${name} piece ${k}`).toBeGreaterThan(0);
      }
    }
  });

  it('hangs every whole pass in front in one dip: lowest near the middle, its two edges of one height, no second dip in it', () => {
    for (const { name, tree, rows, run, rest } of hung) {
      // A bead's turn about the trunk, counted on from the first.
      const turn = new Float64Array(run.count);
      for (let k = 0; k < run.count; k += 1) {
        const angle = Math.atan2(rest.places[k * 3]!, rest.places[k * 3 + 2]!);
        turn[k] = k === 0 ? angle : turn[k - 1]! + (angle - turn[k - 1]! - 2 * Math.PI * Math.round((angle - turn[k - 1]!) / (2 * Math.PI)));
      }
      const up = (tree.highest - tree.lowest) / rows;
      let passes = 0;
      // The whole passes in front lie a quarter round each side of the front, round after round.
      for (let round = 1; round < rows; round += 1) {
        const from = turn.findIndex((t) => t >= round * 2 * Math.PI - Math.PI / 2);
        const to = turn.findIndex((t) => t >= round * 2 * Math.PI + Math.PI / 2);
        expect(from, name).toBeGreaterThan(0);
        expect(to, name).toBeGreaterThan(from + 8);
        passes += 1;
        let low = from;
        for (let k = from; k <= to; k += 1) if (rest.places[k * 3 + 1]! < rest.places[low * 3 + 1]!) low = k;
        const left = rest.places[from * 3 + 1]!;
        const right = rest.places[to * 3 + 1]!;
        const deep = Math.min(left, right) - rest.places[low * 3 + 1]!;
        // Its two edges stand at one height, to a twentieth of the way up from round to round.
        expect(Math.abs(left - right), `${name} round ${round}`).toBeLessThan(up / 20);
        // It is a dip one can see, and no deeper than the settings say.
        expect(deep, `${name} round ${round}`).toBeGreaterThan(0.03);
        expect(deep, `${name} round ${round}`).toBeLessThan(rest.sag + 0.01);
        // Its lowest bead lies in the middle third of the pass.
        expect((turn[low]! - turn[from]!) / (turn[to]! - turn[from]!), `${name} round ${round}`).toBeGreaterThan(1 / 3);
        expect((turn[low]! - turn[from]!) / (turn[to]! - turn[from]!), `${name} round ${round}`).toBeLessThan(2 / 3);
        // One dip: down to the lowest bead and up from it, but for the little a bead stands off a shoot.
        for (let k = from + 1; k <= to; k += 1) {
          const step = rest.places[k * 3 + 1]! - rest.places[k * 3 - 2]!;
          if (k <= low) expect(step, `${name} bead ${k}`).toBeLessThan(0.004);
          else expect(step, `${name} bead ${k}`).toBeGreaterThan(-0.004);
        }
      }
      expect(passes, name).toBe(rows - 1);
      expect(rest.sag, name).toBeLessThanOrEqual(R.dip.deep * up + 1e-9);
    }
  });

  it('keeps the beads a step apart with no hole in the string, the thread a fair line, and no bead under the lowest boughs', () => {
    for (const { name, tree, run, rest } of hung) {
      for (let k = 1; k + 1 < run.count; k += 1) {
        const step = apart(rest.places, k, k + 1);
        expect(step, `${name} bead ${k}`).toBeGreaterThan((B.big + B.small) / 2);
        expect(step - (B.big + B.small) / 2, `${name} bead ${k}`).toBeLessThan(B.small);
        const p = rest.places;
        const out = Math.hypot(p[k * 3]! - (p[k * 3 - 3]! + p[k * 3 + 3]!) / 2, p[k * 3 + 1]! - (p[k * 3 - 2]! + p[k * 3 + 4]!) / 2, p[k * 3 + 2]! - (p[k * 3 - 1]! + p[k * 3 + 5]!) / 2);
        expect(out, `${name} bead ${k}`).toBeLessThan(STEP / 2);
      }
      for (let k = 0; k < run.count; k += 1) expect(rest.places[k * 3 + 1]!, `${name} bead ${k}`).toBeGreaterThanOrEqual(tree.lowest - 1e-4);
    }
  });

  it('leaves no shoot\'s middle line inside a big bead, on the fir with its real shoots too', () => {
    for (const { name, run, kinds, twigs, rest } of hung) {
      expect(rest.inside, name).toBe(0);
      for (let i = 0; i < run.count; i += 1) {
        if (kinds[i] !== 1) continue;
        expect(toShoots(twigs, rest.places[i * 3]!, rest.places[i * 3 + 1]!, rest.places[i * 3 + 2]!), `${name} bead ${i}`).toBeGreaterThanOrEqual(B.big / 2 + R.clear - 1e-5);
      }
    }
    setLook('fraser', true);
    try {
      const tree = growTree('fraser', 7.5, 20261210);
      const { run, kinds, twigs, rest } = hang(tree, 'Spiral', 5, true);
      expect(twigs.length / TWIG_FLOATS).toBeGreaterThan(5000);
      expect(rest.inside).toBe(0);
      expect(rest.rests).toBe(12);
      for (let i = 0; i < run.count; i += 1) {
        if (kinds[i] === 1) expect(toShoots(twigs, rest.places[i * 3]!, rest.places[i * 3 + 1]!, rest.places[i * 3 + 2]!), `bead ${i}`).toBeGreaterThanOrEqual(B.big / 2 + R.clear - 1e-5);
        if (i > 0 && i + 1 < run.count) expect(apart(rest.places, i, i + 1) - (B.big + B.small) / 2, `bead ${i}`).toBeLessThan(B.small);
      }
    } finally {
      setLook('fraser', false);
    }
  });

  it('gives the same places for the same tree and the same garland', () => {
    for (const { name, tree, rows, rest } of hung) expect(sum(hang(tree, 'Spiral', rows, true).rest.places), name).toBe(sum(rest.places));
  });
});

describe('the thread laid on the boughs, with two rests a round and with three', () => {
  // The two settings the drawn variants differ by, set for a test and put back after it.
  const D = R.dip as { round: 2 | 3; boughs: { on: boolean } };
  const kept = { round: D.round, on: D.boughs.on };
  afterEach(() => {
    D.round = kept.round;
    D.boughs.on = kept.on;
    setLook('fraser', false);
  });
  /** The thread alone, before a bead stands off a shoot: the laid pieces, the crown and the thread hung on it. */
  function thread(tree: GrownTree, rows: number, on: boolean, round: 2 | 3) {
    D.boughs.on = on;
    D.round = round;
    const run = laidAsked(tree, 'Crystal Beads', 'Spiral', rows);
    const laid = new Float32Array(run.count * 3);
    for (let i = 0; i < run.count; i += 1) for (let k = 0; k < 3; k += 1) laid[i * 3 + k] = run.pieces[i * GARLAND_FLOATS + k]!;
    const crown: Crown = { reach: (y) => reachAt(tree, y), floor: tree.lowest };
    let off = 0;
    for (let i = 0; i < run.count; i += 1) off += Math.hypot(laid[i * 3]!, laid[i * 3 + 2]!) - crown.reach(laid[i * 3 + 1]!);
    return { run, crown, off: off / run.count, line: dipLine(laid, 0, run.count, crown, drawnTwigs(tree))! };
  }
  /** How many beads of a hung garland stand farther than `way` from every shoot's middle line. */
  function inAir(tree: GrownTree, rows: number, on: boolean, round: 2 | 3, way: number): number {
    D.boughs.on = on;
    D.round = round;
    const { run, twigs, rest } = hang(tree, 'Spiral', rows, true);
    let n = 0;
    for (let i = 0; i < run.count; i += 1) if (toShoots(twigs, rest.places[i * 3]!, rest.places[i * 3 + 1]!, rest.places[i * 3 + 2]!) > way) n += 1;
    return n;
  }

  it('is drawn in to the boughs and nowhere stands farther out than the thread on the outline', () => {
    setLook('fraser', true);
    const tree = growTree('fraser', 7.5, 20261210);
    for (const round of [2, 3] as const) {
      const out = thread(tree, 5, false, round);
      const on = thread(tree, 5, true, round);
      expect(on.line.rests, `${round} rests a round`).toBe(out.line.rests);
      let drawnIn = 0;
      for (let k = 0; k < on.run.count; k += 1) {
        const far = Math.hypot(on.line.places[k * 3]!, on.line.places[k * 3 + 2]!);
        const most = on.crown.reach(on.line.places[k * 3 + 1]!) + on.off;
        expect(far, `${round} rests a round, bead ${k}`).toBeLessThanOrEqual(most + 1e-6);
        expect(on.line.places[k * 3 + 1]!, `${round} rests a round, bead ${k}`).toBeGreaterThanOrEqual(tree.lowest - 1e-9);
        if (far < most - B.big) drawnIn += 1;
      }
      // The fir's boughs fall short of its outline at many places: there the thread is drawn in.
      expect(drawnIn, `${round} rests a round`).toBeGreaterThan(on.run.count / 10);
    }
  });

  it('leaves fewer beads far from every shoot than the thread on the outline does, on the fir with its real shoots', () => {
    setLook('fraser', true);
    const tree = growTree('fraser', 7.5, 20261210);
    for (const round of [2, 3] as const) expect(inAir(tree, 5, true, round, 0.05), `${round} rests a round`).toBeLessThan(inAir(tree, 5, false, round, 0.05));
  });

  it('with three rests a round rests more often, dips less deep, and every pass between two rests dips', () => {
    for (const [species, ft, rows] of [['fraser', 7.5, 5], ['spruce', 7.5, 7], ['noble', 6, 3]] as const) {
      const tree = growTree(species, ft, 20261210);
      const name = `${species} ${ft} ft, ${rows} rows`;
      const two = thread(tree, rows, true, 2).line;
      const { line, run } = thread(tree, rows, true, 3);
      expect(line.rests, name).toBeGreaterThan(two.rests + rows - 2);
      expect(line.sag, name).toBeLessThan(two.sag);
      // The beads that lie lower than both their neighbours a few beads off: one in every pass between two rests.
      let lows = 0;
      const y = (k: number): number => line.places[k * 3 + 1]!;
      for (let k = 1; k + 1 < run.count; k += 1) if (y(k) < y(k - 1) && y(k) <= y(k + 1)) lows += 1;
      expect(lows, name).toBeGreaterThanOrEqual(line.rests - 3);
      expect(lows, name).toBeLessThanOrEqual(line.rests - 1);
    }
  });

  it('keeps the beads a step apart and leaves no shoot inside a big bead, with three rests a round too', () => {
    setLook('fraser', true);
    const tree = growTree('fraser', 7.5, 20261210);
    D.round = 3;
    const { run, kinds, twigs, rest } = hang(tree, 'Spiral', 5, true);
    expect(rest.inside).toBe(0);
    for (let i = 0; i < run.count; i += 1) {
      if (kinds[i] === 1) expect(toShoots(twigs, rest.places[i * 3]!, rest.places[i * 3 + 1]!, rest.places[i * 3 + 2]!), `bead ${i}`).toBeGreaterThanOrEqual(B.big / 2 + R.clear - 1e-5);
      if (i + 1 >= run.count) continue;
      const step = Math.hypot(rest.places[i * 3]! - rest.places[i * 3 + 3]!, rest.places[i * 3 + 1]! - rest.places[i * 3 + 4]!, rest.places[i * 3 + 2]! - rest.places[i * 3 + 5]!);
      expect(step, `bead ${i}`).toBeGreaterThan((B.big + B.small) / 2);
      expect(step - (B.big + B.small) / 2, `bead ${i}`).toBeLessThan(B.small);
    }
  });
});

describe.each(DRAPES)('not asked to hang in dips, %s', (drape) => {
  it('rests as it does when nothing is said of dips', () => {
    const tree = growTree('fraser', 7.5, 20261210);
    const none = hang(tree, drape, 5, false);
    const run = laidAsked(tree, 'Crystal Beads', drape, 5);
    const runs = beadRuns(run, STEP);
    const rest = beadRest(run, runs, beadKinds(runs, run.count), drawnTwigs(tree), { reach: (y) => reachAt(tree, y), floor: tree.lowest });
    expect(sum(rest.places)).toBe(sum(none.rest.places));
  });
});
