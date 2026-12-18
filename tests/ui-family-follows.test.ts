// Decision (1314), 4.b: with the Glass family in sight, a Teardrop chosen on the tree had its tile marked behind
// the other family's name. The family in sight follows the selection when it goes to a hung ornament, and only then.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { defaultOrnament, familyOf } from '../src/app/design';
import { firstView } from '../src/scenes/themes';
import { familyInSight } from '../src/ui/steps';

const config = raw as unknown as Config;
const cat = config.catalogue;
const first = firstView(cat, config.defaults, config.seed);
const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
const brush = defaultOrnament(cat);
const glass = familyOf(brush.design, cat);
const other = cat.ornamentFamilies.find((f) => f.id !== glass)!;
const hung = { ...brush, design: other.designs[0]!, at: 4001 };
const design = { ...first, ornaments: [...first.ornaments.filter((o) => o.at !== 4001 && o.at !== 4002), hung, { ...brush, at: 4002 }] };

describe('the family in sight and the selection (decision (1314), 4.b)', () => {
  it('goes to the family of the ornament the selection went to', () => {
    expect(other.id).not.toBe(glass);
    expect(familyInSight(design, 4001, glass, cat)).toBe(other.id);
    expect(familyInSight(design, 4002, other.id, cat)).toBe(glass);
  });
  it('stays where it was with nothing hung there, and with no selection', () => {
    expect(familyInSight(design, 4003, other.id, cat)).toBe(other.id);
    expect(familyInSight(design, null, other.id, cat)).toBe(other.id);
  });
  it('is asked where the picture changes the selection to a hung ornament, never from the list and never in the film', () => {
    expect(mount).toContain("  function selectHung(at: number): void {\n    if (!host.film) family = familyInSight(store.get(), at, family, cat);\n    host.changeView({ selected: at });\n  }");
    // No other place sets a selection that is not null; the list's own presses do not call it.
    expect(mount.match(/changeView\(\{ selected: (?!null)/g)?.length).toBe(1);
    expect(mount.split('familyInSight(').length - 1).toBe(1);
    const press = mount.slice(mount.indexOf("      case 'family': {"));
    expect(press.slice(0, press.indexOf('break;'))).not.toContain('selectHung');
    // The ornament to hang next is not changed by it.
    const body = mount.slice(mount.indexOf('  function selectHung('), mount.indexOf('  function onPoint('));
    expect(body).not.toContain('brush =');
  });
});
