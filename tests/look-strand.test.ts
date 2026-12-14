import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_WITH_ALL, lookFromAddress, lookSettings, setLook } from '../src/core/lookSettings';
import { airToWood, tipsAt } from '../src/world/lights/lay';
import { BULB_FLOATS, WIRE_FLOATS, strandIsReal, windStrand, type Strand } from '../src/world/lights/strand';
import { growTree, reachAt } from '../src/world/tree/grow';

const SEED = config.seed;
const L = lookSettings.lights.lay;
const AMOUNTS = [config.catalogue.lightAmount.min, config.catalogue.lightAmount.default, config.catalogue.lightAmount.max];

/** Everything a strand is, as one short mark. */
function mark(s: Strand): string {
  const h = createHash('sha256');
  h.update(Buffer.from(s.bulbs.buffer));
  h.update(Buffer.from(s.wire.buffer));
  h.update(`${s.count},${s.wirePoints},${s.spacing},${s.length},${s.turns},${s.standIn}`);
  return h.digest('hex').slice(0, 16);
}

// The marks of the stand-in's strands as they stood before the real strand was written, the fir's own switch off
// and on (the fir grows differently with it on). With the lights' word off every strand must still be these.
const BEFORE: Readonly<Record<string, string>> = {
  'fir off fraser 6 50': '26fcfb861fdfa88d',
  'fir off fraser 6 400': '8aaa1eaa52a726d5',
  'fir off fraser 6 800': 'e70cdc080ac77021',
  'fir off fraser 7.5 50': '993287d22fa07c56',
  'fir off fraser 7.5 400': '1f387b2eb9da4682',
  'fir off fraser 7.5 800': 'd89268d2eb103a2e',
  'fir off noble 6 400': '0f5e99b8b3750610',
  'fir off noble 7.5 800': 'edf400c599f9b355',
  'fir on fraser 6 50': 'd51be8b95f19e74c',
  'fir on fraser 6 400': '1e1147220dd39409',
  'fir on fraser 6 800': '65041755831c13ee',
  'fir on fraser 7.5 50': '702970cb1ea005db',
  'fir on fraser 7.5 400': '58e2fbb99ea2ab5c',
  'fir on fraser 7.5 800': 'a2b9052b270166e7',
  'fir on noble 6 400': '0f5e99b8b3750610',
  'fir on noble 7.5 800': 'edf400c599f9b355',
};

// This file reads the lay's own rules (a bulb every so far along the wire, the wire along the limbs). The three kept
// words (decision (95)) share the bulbs by what a lens sees instead, and are read in look-seen and look-face; here
// they are off.
beforeEach(() => {
  for (const word of LOOK_KEPT) setLook(word, false);
});

afterEach(() => {
  setLook('fraser', false);
  setLook('lights', false);
});

describe('the word for the real strand of lights', () => {
  it('is off until it is asked for, and the address of the page asks for it by name, in a list, or with all', () => {
    expect(lookSettings.lights.real).toBe(false);
    lookFromAddress('?look=fraser');
    expect(lookSettings.lights.real).toBe(false);
    lookFromAddress('?look=fraser,lights');
    expect(lookSettings.lights.real).toBe(true);
    setLook('lights', false);
    lookFromAddress('?look=all');
    expect(lookSettings.lights.real).toBe(true);
    for (const word of LOOK_WITH_ALL) setLook(word, false);
  });

  it('leaves every strand as it was while it is off, the fir real or not', () => {
    for (const [name, was] of Object.entries(BEFORE)) {
      const [, fir, species, feet, count] = name.split(' ');
      setLook('fraser', fir === 'on');
      expect(mark(windStrand(growTree(species!, Number(feet), SEED), Number(count), SEED)), name).toBe(was);
    }
  });

  it('lays the real strand on the real Fraser fir alone: without the fir, and on every other tree, the stand-in stays', () => {
    setLook('lights', true);
    expect(strandIsReal({ species: 'fraser' })).toBe(false);
    for (const [name, was] of Object.entries(BEFORE)) {
      const [, fir, species, feet, count] = name.split(' ');
      if (fir === 'on' && species === 'fraser') continue;
      setLook('fraser', fir === 'on');
      const strand = windStrand(growTree(species!, Number(feet), SEED), Number(count), SEED);
      expect(strand.standIn, name).toBe(true);
      expect(mark(strand), name).toBe(was);
    }
    setLook('fraser', true);
    expect(strandIsReal({ species: 'fraser' })).toBe(true);
    expect(strandIsReal({ species: 'noble' })).toBe(false);
  });
});

describe('the wire laid on the real twigs', () => {
  for (const feet of [6, 7.5]) {
    it(`carries the count asked for on the ${feet} ft fir, the same strand every time, along the limbs`, () => {
      setLook('fraser', true);
      const tree = growTree('fraser', feet, SEED);
      for (const count of AMOUNTS) {
        setLook('lights', false);
        const wound = windStrand(tree, count, SEED);
        setLook('lights', true);
        const strand = windStrand(tree, count, SEED);
        expect(strand.count).toBe(count);
        expect(strand.bulbs.length).toBe(count * BULB_FLOATS);
        expect(strand.standIn).toBe(false);
        expect(strand.laid).toBeDefined();
        for (const v of strand.bulbs) expect(Number.isFinite(v)).toBe(true);
        for (const v of strand.wire) expect(Number.isFinite(v)).toBe(true);
        expect(mark(windStrand(tree, count, SEED))).toBe(mark(strand));
        expect(mark(windStrand(tree, count, SEED + 1))).not.toBe(mark(strand));
        // The winding the hand follows is the stand-in's rule carried on a little way up the shoots round the leader,
        // so it has more turns, and the wire has as many points. The ceiling moved with the lay: it was 1.25 times
        // the stand-in's turns until the winding grew closer toward the top (lay.rise), which gives 1.478 to 1.484
        // times at 6 ft and 1.537 to 1.544 times at 7.5 ft. It is a fence against a winding that runs away.
        expect(strand.turns).toBeGreaterThan(wound.turns);
        expect(strand.turns).toBeLessThan(wound.turns * 1.6);
        expect(strand.wirePoints).toBe(wound.wirePoints);
        // The wire runs along the limbs, in toward the trunk and out again, so it is far longer than the even
        // winding round the outside: 2.1 to 2.8 times it on these two trees. Bounds moved with the lay: the first
        // lay stood between 0.9 and 1.4 times the even winding (its floor had been 1 before that), this one between 1.8 and 3.
        expect(strand.length).toBeGreaterThan(wound.length * 1.8);
        expect(strand.length).toBeLessThan(wound.length * 3);
        expect(strand.spacing).toBeCloseTo(strand.length / count, 9);
        // Most of the wire rests on wood: not under 0.7 of its length (it was 0.15 for the first lay). Where it
        // crosses air it hangs no lower than the lay allows, and few of the places the hand meant are passed by.
        expect(strand.laid!.resting).toBeGreaterThanOrEqual(0.7);
        expect(strand.laid!.deepest).toBeLessThanOrEqual(L.drop + 1e-6);
        expect(strand.laid!.far).toBeLessThan(40);
        // The bulbs go up the strand in order, at even steps of the wire as it is counted: a piece no deeper than
        // `spread.shell` inside the tips counts whole, a deeper one less, down to the share `spread.deep`. (Until
        // trial 2 every piece counted whole, and a bulb's share was its even step of the wire's length.)
        const along = new Float64Array(strand.wirePoints);
        const counted = new Float64Array(strand.wirePoints);
        for (let i = 1; i < strand.wirePoints; i += 1) {
          const o = i * WIRE_FLOATS;
          const piece = Math.hypot(strand.wire[o]! - strand.wire[o - 3]!, strand.wire[o + 1]! - strand.wire[o - 2]!, strand.wire[o + 2]! - strand.wire[o - 1]!);
          // The tips are the fir's real tips at the piece's own place (lay.tips), no longer the smooth outline.
          const mid = [(strand.wire[o]! + strand.wire[o - 3]!) / 2, (strand.wire[o + 1]! + strand.wire[o - 2]!) / 2, (strand.wire[o + 2]! + strand.wire[o - 1]!) / 2] as const;
          const depth = tipsAt(tree, mid[0], mid[1], mid[2]) - Math.hypot(mid[0], mid[2]);
          along[i] = along[i - 1]! + piece;
          counted[i] = counted[i - 1]! + piece * Math.min(1, Math.max(L.spread.deep, 1 - (depth - L.spread.shell) / L.spread.fade));
        }
        let i = 0;
        let before = 0;
        for (let b = 0; b < count; b += 1) {
          const share = strand.bulbs[b * BULB_FLOATS + 3]!;
          expect(share).toBeGreaterThan(before);
          expect(share).toBeLessThan(1);
          before = share;
          const at = share * along[strand.wirePoints - 1]!;
          while (i < strand.wirePoints - 2 && along[i + 1]! < at) i += 1;
          const f = (at - along[i]!) / (along[i + 1]! - along[i]! || 1);
          expect((counted[i]! + (counted[i + 1]! - counted[i]!) * f) / counted[strand.wirePoints - 1]!, `${count} bulbs, bulb ${b}`).toBeCloseTo((b + 0.5) / count, 4);
        }
      }
    });

    it(`keeps every bulb of the ${feet} ft fir out of the wood, inside the tips, near its wire and apart from the next`, () => {
      setLook('fraser', true);
      setLook('lights', true);
      const tree = growTree('fraser', feet, SEED);
      for (const count of AMOUNTS) {
        const s = windStrand(tree, count, SEED);
        // The wire's length up to each of its points: a bulb's fourth number is its share of it.
        const along = new Float64Array(s.wirePoints);
        for (let i = 1; i < s.wirePoints; i += 1) {
          const o = i * WIRE_FLOATS;
          along[i] = along[i - 1]! + Math.hypot(s.wire[o]! - s.wire[o - 3]!, s.wire[o + 1]! - s.wire[o - 2]!, s.wire[o + 2]! - s.wire[o - 1]!);
        }
        expect(along[s.wirePoints - 1]).toBeCloseTo(s.length, 6);
        let least = Infinity;
        for (let b = 0; b < count; b += 1) {
          const o = b * BULB_FLOATS;
          const [x, y, z] = [s.bulbs[o]!, s.bulbs[o + 1]!, s.bulbs[o + 2]!];
          // Out of every limb, the trunk and every twig's stem, by half a bulb's width. Float32 keeps a bulb's place to a hundredth of a millimetre.
          expect(airToWood(tree, x, y, z), `${count} bulbs, bulb ${b}`).toBeGreaterThan(L.bulb - 2e-5);
          // On a branch: no bulb hangs in the air farther than 5 cm from wood.
          expect(airToWood(tree, x, y, z), `${count} bulbs, bulb ${b}`).toBeLessThan(0.05);
          // Inside the tips: the fir's real tips at the bulb's own place (lay.tips), which are never short of the
          // smooth outline. Until the lay measured against them this line read the smooth outline.
          expect(Math.hypot(x, z), `${count} bulbs, bulb ${b}`).toBeLessThan(tipsAt(tree, x, y, z));
          expect(tipsAt(tree, x, y, z)).toBeGreaterThanOrEqual(reachAt(tree, y));
          // Near the point of the wire it sits on, which its fourth number names.
          const at = s.bulbs[o + 3]! * s.length;
          let i = 0;
          while (i < s.wirePoints - 2 && along[i + 1]! < at) i += 1;
          const f = (at - along[i]!) / (along[i + 1]! - along[i]! || 1);
          const w = i * WIRE_FLOATS;
          const off = Math.hypot(s.wire[w]! + (s.wire[w + 3]! - s.wire[w]!) * f - x, s.wire[w + 1]! + (s.wire[w + 4]! - s.wire[w + 1]!) * f - y, s.wire[w + 2]! + (s.wire[w + 5]! - s.wire[w + 2]!) * f - z);
          expect(off, `${count} bulbs, bulb ${b}`).toBeLessThan(L.leash + L.bulb + L.apart);
          for (let a = 0; a < b; a += 1) {
            const q = a * BULB_FLOATS;
            least = Math.min(least, Math.hypot(x - s.bulbs[q]!, y - s.bulbs[q + 1]!, z - s.bulbs[q + 2]!));
          }
        }
        // No two bulbs in one place, at any amount.
        expect(least, `${count} bulbs`).toBeGreaterThan(L.bulb * 2);
        // The wire's own middle is never inside wood.
        for (let i = 0; i < s.wirePoints; i += 1) {
          const o = i * WIRE_FLOATS;
          expect(airToWood(tree, s.wire[o]!, s.wire[o + 1]!, s.wire[o + 2]!), `${count} bulbs, wire point ${i}`).toBeGreaterThan(0);
        }
      }
    });
  }
});
