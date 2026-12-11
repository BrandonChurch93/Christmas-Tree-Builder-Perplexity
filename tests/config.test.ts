import { describe, expect, it } from 'vitest';
import { rawConfig, validateConfig } from '../src/core/config';

type Any = Record<string, any>;
const copy = (): Any => JSON.parse(JSON.stringify(rawConfig));
const broken = (change: (c: Any) => void): string[] => {
  const c = copy();
  change(c);
  return validateConfig(c);
};

describe('config', () => {
  it('the committed config is sound', () => {
    expect(validateConfig(rawConfig)).toEqual([]);
  });
  it('fails on a missing key', () => {
    expect(broken((c) => delete c.film.fps).join('\n')).toContain('missing key: film.fps');
    expect(broken((c) => delete c.catalogue.themes).join('\n')).toContain('missing key: catalogue.themes');
  });
  it('fails on a unit that names a key that does not exist', () => {
    expect(broken((c) => c.units[0].keys.push('NOPE')).join('\n')).toContain('"NOPE"');
  });
  it('fails on a theme that names something outside the catalogue', () => {
    expect(broken((c) => (c.catalogue.themes[0].species = 'palm')).join('\n')).toContain('species "palm"');
    expect(broken((c) => (c.catalogue.themes[0].room = 'garage')).join('\n')).toContain('room "garage"');
    expect(broken((c) => (c.catalogue.themes[0].topper = 'Disco Ball')).join('\n')).toContain('topper "Disco Ball"');
    expect(broken((c) => (c.catalogue.themes[0].garland = 'Chains')).join('\n')).toContain('garland "Chains"');
    expect(broken((c) => (c.catalogue.themes[0].ornaments = 999)).join('\n')).toContain('999 ornaments');
    expect(broken((c) => (c.catalogue.themes[0].lights = 425)).join('\n')).toContain('425 lights');
    expect(broken((c) => (c.catalogue.themes[0].heightFt = 9)).join('\n')).toContain('height 9');
  });
  it('fails when the candle amounts are off their step, or a theme sits on no stop of the amount slider', () => {
    expect(broken((c) => delete c.catalogue.candleAmount).join('\n')).toContain('missing key: catalogue.candleAmount.min');
    expect(broken((c) => (c.catalogue.candleAmount.default = 25)).join('\n')).toContain('catalogue.candleAmount.default');
    expect(broken((c) => (c.catalogue.candleAmount.max = 50)).join('\n')).toContain('catalogue.candleAmount.default');
    const candle = (c: Any): Any => c.catalogue.themes.find((t: Any) => t.bulb === 'candle');
    expect(broken((c) => (candle(c).lights = 26)).join('\n')).toContain('26 lights is not a stop');
    expect(broken((c) => (c.catalogue.themes.find((t: Any) => t.bulb !== 'candle').lights = 25)).join('\n')).toContain('25 lights is not a stop');
  });
  it('fails on a typeface with no plain name', () => {
    expect(broken((c) => delete c.typefaces.display).join('\n')).toContain('missing key: typefaces.display');
    expect(broken((c) => (c.typefaces.interface = "Satoshi', serif")).join('\n')).toContain('typefaces.interface');
  });
  it('fails on defaults that do not exist', () => {
    expect(broken((c) => (c.defaults.species = 'palm')).join('\n')).toContain('defaults.species');
    expect(broken((c) => (c.defaults.room = 'garage')).join('\n')).toContain('defaults.room');
    expect(broken((c) => (c.defaults.theme = 'neon')).join('\n')).toContain('defaults.theme');
  });
  it('fails when the film bars and frames disagree', () => {
    expect(broken((c) => (c.film.bars = 33)).join('\n')).toContain('film.seconds');
    expect(broken((c) => (c.film.frames = 2000)).join('\n')).toContain('film.frames');
  });
  it('fails on a landmark off the grid, outside the film or out of order', () => {
    expect(broken((c) => (c.film.landmarks.dropFrame = 961)).join('\n')).toContain('off the beat grid');
    expect(broken((c) => (c.film.landmarks.endCardFrame = 4000)).join('\n')).toContain('outside the film');
    expect(broken((c) => (c.film.landmarks.grooveFrame = 120)).join('\n')).toContain('not after the landmark before it');
  });
  it('fails on a missing approved picture when the disk is checked', () => {
    const problems = validateConfig(copy(), { approvedExists: (f) => !f.includes('M1') });
    expect(problems.some((p) => p.includes('approved picture is missing'))).toBe(true);
  });
  it('fails on a key that belongs to nothing', () => {
    expect(broken((c) => (c.keys.ZZ9 = { file: 'references/approved/ZZ9.jpg', title: 'stray' })).join('\n')).toContain('"ZZ9" belongs to no unit');
  });
  it('fails when the quality bar is moved or the hours are guessed', () => {
    expect(broken((c) => (c.quality.minimum = 6)).join('\n')).toContain('quality.minimum');
    expect(broken((c) => (c.quality.aim = 8)).join('\n')).toContain('quality.aim');
    expect(broken((c) => (c.quality.hours = 20)).join('\n')).toContain('quality.hours');
    expect(
      broken((c) => {
        c.quality.hours = 24;
        c.quality.hoursPickedOn = null;
      }).join('\n'),
    ).toContain('hoursPickedOn');
  });
  it('fails when a name is not the project name', () => {
    expect(broken((c) => (c.pageTitle = 'Tree Thing')).join('\n')).toContain('pageTitle');
    expect(broken((c) => (c.export.files.withPrompt = 'Film - With Prompt')).join('\n')).toContain('export.files.withPrompt');
  });
});
