// The three trials for the ball with a picture of its own (src/world/ornaments/balls.ts): the words owngold,
// ownlamps and ownfire of the address's look. Each is off unless it is named, the word all names none, and with
// none named the glass's text is what it was to the letter (the pins of that text in the other tests hold it).
import { afterEach, describe, expect, it } from 'vitest';
import { ballFragment, OWN_FIRE_HEART, OWN_GOLD_DRAW, OWN_LAMP_GLOW, OWN_TRIALS, ownTrialsFromAddress, ownTrialsOn, setOwnTrials } from '../src/world/ornaments/balls';

const OFF = { gold: 0, lamps: 0, fire: 0 };

describe('the trials for the ball with a picture of its own', () => {
  afterEach(() => setOwnTrials(null));

  it('are off unless a word names them, and the word all names none', () => {
    expect(ownTrialsOn()).toEqual(OFF);
    expect(ownTrialsFromAddress('')).toEqual(OFF);
    expect(ownTrialsFromAddress('?look=all')).toEqual(OFF);
    expect(ownTrialsFromAddress('?look=all,fineroom,-owngold')).toEqual(OFF);
    expect(ownTrialsFromAddress('?look=all,owngolden,xownfire')).toEqual(OFF);
  });

  it('take each word by its name, with its own number or the one that follows it', () => {
    expect(ownTrialsFromAddress('?look=all,owngold')).toEqual({ ...OFF, gold: OWN_TRIALS.gold });
    expect(ownTrialsFromAddress('?look=all,ownlamps')).toEqual({ ...OFF, lamps: OWN_TRIALS.lamps });
    expect(ownTrialsFromAddress('?look=all,ownfire')).toEqual({ ...OFF, fire: OWN_TRIALS.fire });
    expect(ownTrialsFromAddress('?look=all,owngold:0.4,ownlamps:0.2,ownfire:2')).toEqual({ gold: 0.4, lamps: 0.2, fire: 2 });
  });

  it('add nothing to the glass\'s text while they are off', () => {
    const plain = ballFragment();
    setOwnTrials(OFF);
    expect(ballFragment()).toBe(plain);
    for (const mark of ['ownBulbs', 'fireTop', 'owngold', 'ownlamps', 'ownfire']) expect(plain.includes(mark)).toBe(false);
  });

  it('each add their own lines and no other, for the ball that reads its own picture alone', () => {
    const plain = ballFragment();
    const lines = (text: string): string[] => text.split('\n');
    const added = (trials: { gold: number; lamps: number; fire: number }): string[] => {
      setOwnTrials(trials);
      const now = lines(ballFragment());
      const before = lines(plain);
      // Every line of the plain text is still there, in its order: what is left over is what the word added.
      const extra: string[] = [];
      let at = 0;
      for (const line of now) {
        if (at < before.length && line === before[at]) at += 1;
        else extra.push(line);
      }
      expect(at).toBe(before.length);
      return extra;
    };
    const gold = added({ ...OFF, gold: 3 });
    expect(gold.join('\n')).toContain('lac = pow(lac, vec3(3.0));');
    expect(gold.join('\n')).toContain(`${OWN_GOLD_DRAW} * smoothstep(0.7, 1.0, seen.g / max(seen.r, 1e-4))`);
    const fire = added({ ...OFF, fire: 1 });
    expect(fire.join('\n')).toContain('vec3 fireSeen = seen;');
    expect(fire.join('\n')).toContain('float fireHalf = 0.5;');
    expect(fire.join('\n')).toContain(`${OWN_FIRE_HEART} * fireHalf * log(1.0 + fireOver)`);
    const lamps = added({ ...OFF, lamps: 0.25 });
    expect(lamps.join('\n')).toContain('if (uLights.x < 0.5 || uOwn < 0.5) return vec3(0.0);');
    expect(lamps.join('\n')).toContain('float size = 0.25 * a.w / far;');
    expect(lamps.join('\n')).toContain(`${OWN_LAMP_GLOW} * exp(-off * off / (6.0 * wide * wide))`);
    expect(lamps.join('\n')).toContain('seen += ownBulbs(way);');
    // No word touches a ball that reads the shared picture: what the gold and the fire write, they write under
    // the owner's mark, and the lamps' points are nothing for any other ball.
    for (const set of [gold, fire]) {
      const writes = set.filter((line) => /^\s*(seen|lac) = /.test(line));
      expect(writes.length).toBeGreaterThan(0);
      for (const line of writes) expect(line.startsWith('      ')).toBe(true);
      expect(set.filter((line) => line === '    if (uOwn > 0.5) {').length).toBe(1);
    }
    // All three together add what each adds by itself.
    expect(added({ gold: 3, lamps: 0.25, fire: 1 }).length).toBe(gold.length + fire.length + lamps.length);
  });
});
