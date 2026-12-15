// The eight steps as the panel draws them: every choice of the catalogue is a control, with the copy's words.
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { defaultOrnament, familyOf } from '../src/app/design';
import { firstView } from '../src/scenes/themes';
import { applyEdit, type Ctx } from '../src/ui/actions';
import { copy } from '../src/ui/copy';
import { ICONS, icon } from '../src/ui/icons';
import { litBulbs, loaderHtml, loaderStage } from '../src/ui/loader';
import { STEP_ICONS, esc, liveText, railHtml, statsHtml, stepHtml, type PanelState } from '../src/ui/steps';

const config = raw as unknown as Config;
const cat = config.catalogue;
const ctx: Ctx = { cat, defaults: config.defaults, seed: config.seed };
const first = firstView(cat, config.defaults, config.seed);
const brush = defaultOrnament(cat);
const at = (step: string, design = first, selected: number | null = null): PanelState => ({ design, step, family: familyOf(brush.design, cat), brush, selected });
const controls = (html: string, a: string): string[] => [...html.matchAll(new RegExp(`data-a="${a}"(?: data-v="([^"]*)")?`, 'g'))].map((m) => m[1] ?? '');

describe('the steps', () => {
  it('lists the eight steps in the rail, each with an icon, the open one marked', () => {
    expect(cat.steps.length).toBe(8);
    expect(STEP_ICONS.length).toBe(cat.steps.length);
    const html = railHtml(cat, 'Lights');
    expect(controls(html, 'step')).toEqual([...cat.steps]);
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(controls(html, 'startOver').length).toBe(1);
  });

  it('draws every step with a way on and no markup left open', () => {
    for (const step of cat.steps) {
      const html = stepHtml(at(step), ctx);
      expect(html.length).toBeGreaterThan(200);
      expect(controls(html, 'next').length, step).toBe(1);
      expect(html).not.toContain('undefined');
      expect(html).not.toContain('NaN');
      expect(html).not.toContain('[object');
      // Every button says what it is.
      for (const b of html.match(/<button[^>]*>/g) ?? []) expect(b).toContain('type="button"');
    }
  });

  it('offers every choice of the catalogue as a control', () => {
    expect(controls(stepHtml(at('Themes'), ctx), 'theme')).toEqual(cat.themes.map((t) => t.id));
    const tree = stepHtml(at('Tree'), ctx);
    expect(controls(tree, 'species')).toEqual(cat.species.map((s) => s.id));
    expect(controls(tree, 'heightFt').map(Number)).toEqual([...cat.heightsFt]);
    expect(controls(tree, 'snow')).toEqual(cat.snow.map((s) => s.id));
    const lights = stepHtml(at('Lights'), ctx);
    expect(controls(lights, 'bulb')).toEqual(cat.bulbs.map((b) => b.id));
    expect(controls(lights, 'motion')).toEqual(cat.lightMotions.map((m) => m.id));
    expect(controls(lights, 'lights').length).toBe(1);
    // The amount slider runs over its stops by their place: 0 and the light amounts for a strand bulb.
    expect(lights).toContain('min="0"');
    expect(lights).toContain(`max="${1 + (cat.lightAmount.max - cat.lightAmount.min) / cat.lightAmount.step}"`);
    const orn = stepHtml(at('Ornaments'), ctx);
    expect(controls(orn, 'family')).toEqual(cat.ornamentFamilies.map((f) => f.id));
    expect(controls(orn, 'brush-finish')).toEqual([...cat.finishes]);
    expect(controls(orn, 'brush-size')).toEqual([...cat.ornamentSizes]);
    expect(controls(orn, 'fill').length).toBeGreaterThanOrEqual(1);
    const garland = stepHtml(at('Garland'), ctx);
    expect(controls(garland, 'garland')).toEqual([...cat.garlands]);
    expect(controls(garland, 'drape')).toEqual([...cat.garlandDrapes]);
    const topper = stepHtml(at('Topper'), ctx);
    expect(controls(topper, 'topper')).toEqual([...cat.toppers]);
    expect(controls(topper, 'topperSize')).toEqual([...cat.topperSizes]);
    const base = stepHtml(at('Base'), ctx);
    expect(controls(base, 'base')).toEqual([...cat.bases]);
    expect(controls(base, 'paper')).toEqual(cat.papers.map((p) => p[0]));
    expect(controls(base, 'gifts').sort()).toEqual(['-1', '1']);
    const room = stepHtml(at('Room'), ctx);
    expect(controls(room, 'room')).toEqual(cat.rooms.map((r) => r.id));
    expect(controls(room, 'lamps').length).toBe(1);
  });

  it('keeps the Lights controls on a tree with no strand and says why nothing shows', () => {
    const d = applyEdit(first, { species: 'aluminum' }, ctx).design;
    const html = stepHtml(at('Lights', d), ctx);
    expect(html).toContain(esc(copy.added.noStrand));
    expect(controls(html, 'bulb').length).toBe(cat.bulbs.length);
    expect(stepHtml(at('Lights'), ctx)).not.toContain(esc(copy.added.noStrand));
    expect(statsHtml(d)).not.toBe(statsHtml(first));
  });

  it('gives a dragged slider its words without drawing the step again', () => {
    // An amount that is not the first design's own: the first stands at the most since row 161, so the least is taken.
    const amount = first.lights === cat.lightAmount.max ? cat.lightAmount.min : cat.lightAmount.max;
    const other = applyEdit(first, { lights: amount }, ctx).design;
    expect(other.lights).toBe(amount);
    expect(liveText(at('Lights', other), ctx).lights).not.toBe(liveText(at('Lights'), ctx).lights);
    expect(liveText(at('Lights', other), ctx).lights).toContain(String(amount));
  });

  it('escapes what it writes into markup', () => {
    expect(esc('<a href="x">&</a>')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');
  });
});

describe('the icons', () => {
  it('are line drawings that read as decoration', () => {
    for (const name of Object.keys(ICONS) as (keyof typeof ICONS)[]) {
      const svg = icon(name);
      expect(svg.startsWith('<svg')).toBe(true);
      expect(svg).toContain('aria-hidden="true"');
    }
  });
});

describe('the preloader', () => {
  it('names the stage for a share of the loading and ends on ready', () => {
    expect(loaderStage(0)).toBe(copy.loader.stages[0].text);
    expect(loaderStage(100)).toBe(copy.loader.ready);
    for (const s of copy.loader.stages) expect(loaderStage(s.from)).toBe(s.text);
  });
  it('lights the bulbs in step with the percentage', () => {
    expect(litBulbs(0, 22)).toBe(0);
    expect(litBulbs(50, 22)).toBe(11);
    expect(litBulbs(100, 22)).toBe(22);
    expect(litBulbs(140, 22)).toBe(22);
    expect(litBulbs(-5, 22)).toBe(0);
  });
  it('is a status a reader hears, with the copy of the approved loader', () => {
    const html = loaderHtml();
    expect(html).toContain('role="status"');
    expect(html).toContain(copy.loader.heading);
  });
});
