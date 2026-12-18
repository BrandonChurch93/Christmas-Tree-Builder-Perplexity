// The Lights out switch shows its state in the frame its class lands (decisions (1415), (1417) 5). A walk at 1440 by
// 900 (Dec 18, software, about 10 s a frame) read the class on the button and on the switch at once after the press,
// and the track and the knob still at the start of their glide of 0.18 s three frames later: the room was dark and
// the switch that darkened it looked lit. These two switches (the bar's and photo mode's) take no glide.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
const mount = read('../src/ui/mount.ts');
const css = read('../src/ui/ui.css');

/** Every rule of the sheet as [selectors, declarations], comments taken out; rules inside @media count too. */
function rules(sheet: string): [string, string][] {
  const out: [string, string][] = [];
  const bare = sheet.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of bare.matchAll(/([^{}]+)\{([^{}]*)\}/g)) out.push([m[1]!.trim(), m[2]!.trim()]);
  return out;
}

const MEND = '#app:not(.film) .pill.lo .switch,#app:not(.film) .pill.lo .switch::after{transition:none}';

describe('the Lights out switch shows its state at once (decision (1417), 5)', () => {
  it('takes no glide, track and knob, outside the film', () => {
    expect(css).toContain(MEND);
  });

  it('is the only word on a glide for a switch in a Lights out pill', () => {
    const said = rules(css).filter(([sel, body]) => /\.pill\.lo\b[^,]*\.switch/.test(sel) && /transition/.test(body));
    expect(said.map(([sel, body]) => `${sel}{${body}}`)).toEqual([MEND]);
  });

  it('leaves the film\'s own shots as they were: the row is under #app:not(.film) alone', () => {
    const film = rules(css).filter(([sel, body]) => /#app\.film/.test(sel) && /\.switch/.test(sel) && /transition/.test(body));
    expect(film).toEqual([]);
    expect(MEND.split(',').every((s) => s.startsWith('#app:not(.film) '))).toBe(true);
  });

  it('leaves the panel\'s own switches their glide of 0.18 s', () => {
    expect(css).toContain('.switch{position:relative;flex:none;width:2.25rem;height:1.25rem;border-radius:999px;background:rgba(244,236,221,.2);transition:background .18s ease}');
    expect(css).toContain('transition:transform .18s ease,background .18s ease}');
  });

  it('is both Lights out switches: each is a pill of class lo with a switch in it', () => {
    expect(mount).toContain('<button class="pill lo${on ? \' on\' : \'\'}" id="${id}" type="button" role="switch" aria-checked="${on}"');
    expect(mount).toContain('<span class="switch${on ? \' on\' : \'\'}" aria-hidden="true"></span></button>`;');
    expect(mount).toContain("lo('btn-out', copy.bar.lightsOutTurnOff, false)");
    expect(mount).toContain("lo('btn-on', copy.bar.lightsOutTurnOn, true)");
  });

  it('gets its class and says its state to a screen reader in the same drawing of the bars', () => {
    const at = mount.indexOf("for (const b of $$('[data-a=\"lightsOut\"]')) {");
    expect(at).toBeGreaterThan(0);
    const row = mount.slice(at, at + 420);
    expect(row).toContain("b.classList.toggle('on', v.lightsOut);");
    expect(row).toContain("b.setAttribute('aria-checked', String(v.lightsOut));");
    expect(row).toContain("b.querySelector('.switch')?.classList.toggle('on', v.lightsOut);");
  });
});
