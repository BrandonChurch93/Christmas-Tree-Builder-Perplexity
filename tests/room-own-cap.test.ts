// The upper end of the word ownlamps (src/world/ornaments/balls.ts): the word owncap of the address's look. It is
// off unless it is named, the word all does not name it, without the word ownlamps it writes nothing, and with it
// off the glass's text is what it was to the letter.
import { afterEach, describe, expect, it } from 'vitest';
import { ballFragment, OWN_LAMPS_CAP, ownCapFromAddress, ownCapOn, ownTrialsFromAddress, setOwnCap, setOwnTrials } from '../src/world/ornaments/balls';

const OFF = { gold: 0, lamps: 0, fire: 0 };
const LAMPS = { ...OFF, lamps: 0.25 };

/** The bend the drawing's text writes, in numbers: the brightest colour before, the upper end, what it is after. */
const bent = (top: number, cap: number): number => {
  const half = cap / 2;
  return top > half ? half + half * (1 - Math.exp(-(top - half) / half)) : top;
};

describe('the upper end of the points of the word ownlamps', () => {
  afterEach(() => {
    setOwnCap(null);
    setOwnTrials(null);
  });

  it('is off unless its word names it, and the word all does not', () => {
    expect(ownCapOn()).toBe(0);
    expect(ownCapFromAddress('')).toBe(0);
    expect(ownCapFromAddress('?look=all')).toBe(0);
    expect(ownCapFromAddress('?look=all,owngold,ownlamps,ownfire')).toBe(0);
    expect(ownCapFromAddress('?look=all,-owncap,owncapped,xowncap')).toBe(0);
  });

  it('takes its own number or the one that follows it, and leaves the three trials as they are', () => {
    expect(OWN_LAMPS_CAP).toBe(1);
    expect(ownCapFromAddress('?look=all,owncap')).toBe(OWN_LAMPS_CAP);
    expect(ownCapFromAddress('?look=all,ownlamps,owncap:0.6')).toBe(0.6);
    expect(ownTrialsFromAddress('?look=all,owncap')).toEqual(OFF);
    expect(ownTrialsFromAddress('?look=all,ownlamps,owncap:0.6')).toEqual(LAMPS);
  });

  it('writes nothing without the word ownlamps, and nothing while it is off', () => {
    const plain = ballFragment();
    setOwnCap(1);
    expect(ballFragment()).toBe(plain);
    expect(plain.includes('capTop')).toBe(false);
    setOwnCap(0);
    setOwnTrials(LAMPS);
    const lamps = ballFragment();
    expect(lamps.includes('capTop')).toBe(false);
    expect(lamps).toContain('  return sum * uLights.y;\n}');
  });

  it('adds its own lines inside the points alone and takes one line of theirs', () => {
    setOwnTrials(LAMPS);
    setOwnCap(0);
    const before = ballFragment().split('\n');
    setOwnCap(1);
    const now = ballFragment().split('\n');
    const extra: string[] = [];
    const gone: string[] = [];
    let at = 0;
    for (const line of now) {
      while (at < before.length && before[at] !== line && before.slice(at + 1).includes(line)) {
        gone.push(before[at]!);
        at += 1;
      }
      if (at < before.length && line === before[at]) at += 1;
      else extra.push(line);
    }
    expect(at).toBe(before.length);
    // The one line taken is the points' plain end; what stands for it is the same sum, bent, and nothing else.
    expect(gone).toEqual(['  return sum * uLights.y;']);
    expect(extra.filter((line) => !line.trim().startsWith('//'))).toEqual([
      '  sum *= uLights.y;',
      '  float capTop = max(sum.r, max(sum.g, sum.b));',
      '  float capHalf = 0.5;',
      '  if (capTop > capHalf) sum *= (capHalf + capHalf * (1.0 - exp(-(capTop - capHalf) / capHalf))) / capTop;',
      '  return sum;',
    ]);
    // They stand inside the points' own function, which is nothing for a ball that reads the shared picture.
    const text = now.join('\n');
    const from = text.indexOf('vec3 ownBulbs(vec3 way) {');
    const end = text.indexOf('\n}', from);
    expect(from).toBeGreaterThan(0);
    expect(text.indexOf('capTop')).toBeGreaterThan(from);
    expect(text.lastIndexOf('capTop')).toBeLessThan(end);
    expect(text.slice(from, end)).toContain('if (uLights.x < 0.5 || uOwn < 0.5) return vec3(0.0);');
    // The number named is the number written.
    setOwnCap(0.6);
    expect(ballFragment()).toContain('  float capHalf = 0.3;');
  });

  it('bends nothing under half of the number, never passes the number and never turns back', () => {
    for (const cap of [0.6, 1, 2]) {
      expect(bent(cap / 2, cap)).toBe(cap / 2);
      expect(bent(cap / 4, cap)).toBe(cap / 4);
      let last = 0;
      for (let top = 0; top <= 40; top += 0.01) {
        const b = bent(top, cap);
        expect(b).toBeLessThanOrEqual(cap);
        expect(b).toBeLessThanOrEqual(top + 1e-12);
        expect(b).toBeGreaterThanOrEqual(last);
        last = b;
      }
      // No step where the bend begins: a hair over the half is a hair over the half.
      expect(bent(cap / 2 + 1e-6, cap) - cap / 2).toBeLessThan(2e-6);
    }
  });
});
