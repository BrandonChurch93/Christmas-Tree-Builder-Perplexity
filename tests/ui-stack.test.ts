// The free space of a step falls at the foot (decision (798), point 4). On the Lights step the release list has one
// bulb, so its row is not drawn, and Amount and Motion stood far under Colour with empty panel between; the
// Ornaments step had the like under its cards. In those two steps the fixed part stands straight under the list.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { defaultOrnament, familyOf } from '../src/app/design';
import { releaseCatalogue } from '../src/app/release';
import { firstView } from '../src/scenes/themes';
import type { Ctx } from '../src/ui/actions';
import { stepHtml, type PanelState } from '../src/ui/steps';

const config = raw as unknown as Config;
const css = readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8');

describe('the free space of a step', () => {
  for (const [name, cat] of [['the release list', releaseCatalogue(config.catalogue, config.defaults)], ['the whole catalogue', config.catalogue]] as const) {
    it(`falls at the foot on the Lights and the Ornaments steps alone, on ${name}`, () => {
      const ctx: Ctx = { cat, defaults: config.defaults, seed: config.seed };
      const design = firstView(cat, config.defaults, config.seed);
      const brush = defaultOrnament(cat);
      for (const step of cat.steps) {
        const html = stepHtml({ design, step, family: familyOf(brush.design, cat), brush, selected: null } as PanelState, ctx);
        const wraps = html.match(/<div class="scroll-wrap[^"]*">/g) ?? [];
        expect(wraps.length, step).toBe(1);
        expect(wraps[0], step).toBe(step === 'Lights' || step === 'Ornaments' ? '<div class="scroll-wrap stack">' : '<div class="scroll-wrap">');
        // The fixed part follows the list straight, so the one rule of the style sheet finds it.
        expect(html.includes('<div class="sb"><i></i></div></div><div class="fixed">'), step).toBe(true);
      }
    });
  }

  it('is two rules of the style sheet, and the rules of every other step stand as they were', () => {
    expect(css).toContain('.scroll-wrap{position:relative;flex:1 1 auto;min-height:0;display:flex;flex-direction:column}');
    expect(css).toContain('.fixed{flex:none}');
    expect(css).toContain('.scroll-wrap.stack{flex:0 1 auto}');
    expect(css).toContain('.scroll-wrap.stack + .fixed{flex:1 0 auto}');
    expect(css.split('.scroll-wrap.stack').length).toBe(3);
    // In the sheet both are laid out by the sheet's own rules.
    expect(css).toContain('[data-layout="sheet"] .scroll-wrap,[data-layout="sheet"] .scroll,[data-layout="sheet"] .fixed{display:contents}');
  });
});
