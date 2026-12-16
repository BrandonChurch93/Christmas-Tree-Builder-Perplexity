// The Custom card's tick (decision (798), point 3): chosen, the Custom card of the Lights step drew its tick over its
// own name, because the two rules that place the card's picture and name took the tick too. They take the card's own
// picture and name alone now, with no word in any address, on the visitor's page and in the film's panel alike.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { defaultCustomLight, defaultOrnament, familyOf } from '../src/app/design';
import { releaseCatalogue } from '../src/app/release';
import { firstView } from '../src/scenes/themes';
import { applyEdit, type Ctx } from '../src/ui/actions';
import { customLightChosen, stepHtml, type PanelState } from '../src/ui/steps';

const read = (file: string): string => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

describe('the Custom card\'s tick', () => {
  const css = read('src/ui/ui.css');

  it('is not taken by the rules that place the card\'s picture and name', () => {
    expect(css).toContain('.tile.custom .ph > svg{width:1.25rem;height:1.25rem;color:var(--ink-2);stroke-width:1.5}');
    expect(css).toContain('.tile.custom .ph > span:not(.ck){position:absolute;left:.6rem;bottom:.4rem;font-size:.75rem;color:var(--ink)}');
    expect(css.includes('.tile.custom .ph svg{')).toBe(false);
    expect(css.includes('.tile.custom .ph span{')).toBe(false);
  });

  it('stands in the top corner, as on the other colour cards, by the tick\'s own rules', () => {
    expect(css).toContain('.tile .ck{position:absolute;right:.4rem;bottom:.4rem;width:1.25rem;height:1.25rem;border-radius:50%;background:var(--gold);color:var(--on-gold);');
    expect(css).toContain('.tile .cp + .ck{top:.4rem;bottom:auto}');
    expect(css).toContain('.tile.custom .ck{top:.4rem;bottom:auto}');
  });

  it('hangs on no word of any address', () => {
    expect(css.includes('data-tick')).toBe(false);
    for (const file of ['src/main.ts', 'src/app/release.ts']) expect(read(file).toLowerCase().includes('tick'), file).toBe(false);
  });
});

// Once a custom colour is chosen the Custom card wears it, and it is blank only before (decision (798), point 3).
describe('the Custom card\'s own colour', () => {
  const config = raw as unknown as Config;
  const cat = releaseCatalogue(config.catalogue, config.defaults);
  const ctx: Ctx = { cat, defaults: config.defaults, seed: config.seed };
  const first = firstView(cat, config.defaults, config.seed);
  const brush = defaultOrnament(cat);
  const lights = (design = first): string => stepHtml({ design, step: 'Lights', family: familyOf(brush.design, cat), brush, selected: null } as PanelState, ctx);
  const card = (html: string): string => html.match(/<label class="tile custom[^>]*>/)?.[0] ?? '';
  const css = read('src/ui/ui.css');

  it('is blank before a visitor has chosen a colour: the palette alone', () => {
    expect(first.lightColour).not.toBe('custom');
    expect(first.customLight.toUpperCase()).toBe(defaultCustomLight(cat).toUpperCase());
    expect(customLightChosen(first, cat)).toBe(false);
    expect(card(lights())).toBe('<label class="tile custom">');
  });

  it('wears the chosen colour from the choice on, also after another card is taken', () => {
    const chosen = applyEdit(first, { lightColour: 'custom', customLight: '#3366FF' }, ctx).design;
    expect(customLightChosen(chosen, cat)).toBe(true);
    expect(card(lights(chosen))).toBe('<label class="tile custom on own" style="--own:#3366FF">');
    const left = applyEdit(chosen, { lightColour: 'warm' }, ctx).design;
    expect(left.customLight).toBe('#3366FF');
    expect(card(lights(left))).toBe('<label class="tile custom own" style="--own:#3366FF">');
    // The Custom card pressed with the colour a design is born with: chosen, and worn.
    const born = applyEdit(first, { lightColour: 'custom' }, ctx).design;
    expect(card(lights(born))).toBe(`<label class="tile custom on own" style="--own:${defaultCustomLight(cat).toUpperCase()}">`);
  });

  it('draws it as one lit bulb in the palette\'s place, by two rules of the style sheet', () => {
    expect(css).toContain('.tile.custom.own .ph > svg{display:none}');
    expect(css).toContain('.tile.custom.own .ph::before{content:"";width:1.375rem;height:1.375rem;border-radius:50%;background:var(--own);');
    expect(css.split('--own').length).toBe(3);
  });
});
