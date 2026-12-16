// The paper swatches of the Base step are named for the ear by the design's own names, as their titles name them
// for the eye. The walk of (479) 6 heard Wrapping 1 to 4 where the design names all four; decision (493) 4.
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { defaultOrnament, familyOf, firstDesign } from '../src/app/design';
import { RELEASE, fitKind, releaseCatalogue } from '../src/app/release';
import type { Ctx } from '../src/ui/actions';
import { copy } from '../src/ui/copy';
import { paperName, stepHtml, type PanelState } from '../src/ui/steps';

const config = raw as unknown as Config;

describe('the names of the paper swatches for the ear', () => {
  it('are the design\'s own names in the release list and in the whole catalogue, each its title too, and none a number', () => {
    for (const cat of [releaseCatalogue(config.catalogue, config.defaults), config.catalogue]) {
      const ctx: Ctx = { cat, defaults: config.defaults, seed: config.seed };
      const brush = fitKind(defaultOrnament(cat), cat);
      const state: PanelState = { design: firstDesign(cat, config.defaults), step: 'Base', family: familyOf(brush.design, cat), brush, selected: null };
      const html = stepHtml(state, ctx);
      const swatches = [...html.matchAll(/<button type="button" class="[^"]*" aria-pressed="(?:true|false)" style="[^"]*" aria-label="([^"]*)" title="([^"]*)" data-a="paper" data-v="([^"]*)">/g)];
      const names = cat.papers.map((p) => p[0]!);
      expect(names.length).toBeGreaterThanOrEqual(4);
      expect(swatches.map((m) => m[1])).toEqual(names);
      // The ear's name, the eye's title and the value the press carries are one word.
      for (const m of swatches) expect([m[1], m[2]]).toEqual([m[3], m[3]]);
      expect(html).not.toContain('Wrapping');
    }
    expect(RELEASE.papers).toEqual(['Kraft and red', 'Ivory and gold', 'Forest and champagne', 'Crimson and ivory']);
  });

  it('falls back to the place in the row only for a paper with no name', () => {
    expect(paperName('Ivory and gold', 1)).toBe('Ivory and gold');
    expect(paperName('', 2)).toBe(copy.base.wrapping(3));
    expect(paperName('  ', 0)).toBe('Wrapping 1');
    expect(paperName(undefined, 3)).toBe('Wrapping 4');
    expect(paperName(null, 0)).toBe('Wrapping 1');
  });
});
