// FAULT f, decision (1426), 2. While Move or Copy was armed the bar of the selected ornament still took taps: on a
// phone a tap meant for a branch just above the ball landed on Remove, and the ball was removed (73 to 72; the bar
// stood 158 by 48 px over the tree above the chosen ball). While one is armed the two other buttons rest: they
// take no tap, the tap goes through to the tree, they are drawn dimmed; the armed button stays live to let go.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { barRests } from '../src/ui/first';

const css = readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8');
const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
const BUTTONS = ['sel-move', 'sel-copy', 'sel-remove'] as const;

describe('the bar of the selected ornament while Move or Copy is armed', () => {
  it('rests nothing while nothing is armed', () => {
    for (const a of BUTTONS) expect(barRests(null, a, false)).toBe(false);
  });

  it('rests Copy and Remove while Move is armed, and Move stays live to let go', () => {
    expect(BUTTONS.map((a) => barRests('move', a, false))).toEqual([false, true, true]);
  });

  it('rests Move and Remove while Copy is armed, and Copy stays live to let go', () => {
    expect(BUTTONS.map((a) => barRests('copy', a, false))).toEqual([true, false, true]);
  });

  it('rests nothing in the film, whatever is armed', () => {
    for (const armed of ['move', 'copy', null] as const) for (const a of BUTTONS) expect(barRests(armed, a, true)).toBe(false);
  });

  it('is told to the page wherever the bars are drawn: the resting buttons are not to be had, and the marker says one is armed', () => {
    const bars = mount.slice(mount.indexOf('function drawBars(): void {'), mount.indexOf('function drawMarker(): void {'));
    expect(bars).toContain("for (const b of $$('#marker .mk-bar .ib')) b.toggleAttribute('data-rest', barRests(armed?.kind ?? null, b.dataset.a ?? '', !!host.film));");
    // Decision (1447), 3: the walk by keys stays as it was. No button of the bar is ever disabled.
    expect(bars).not.toMatch(/mk-bar \.ib'\)\) b\.disabled/);
    expect(bars).toContain("marker.toggleAttribute('data-armed', armed !== null && !host.film);");
  });

  it('lets a tap on the bar and on a resting button through to the tree, and keeps the armed button live', () => {
    expect(css).toContain('#marker[data-armed] .mk-bar,#marker[data-armed] .mk-bar .ib[data-rest]{pointer-events:none}');
    expect(css).toContain('#marker[data-armed] .mk-bar .ib:not([data-rest]){pointer-events:auto}');
    // The row that makes the bar take taps at all is weaker than the armed row, wherever the two stand.
    expect(css).toMatch(/#marker \.mk-bar,[^{]*\{pointer-events:auto\}/);
  });

  it('gives the armed button the whole gap to a resting neighbour: a tap between two buttons is never the tree\'s', () => {
    expect(css).toContain('#marker[data-armed] .mk-bar .ib:not([data-rest])::after{right:-.125rem}');
    expect(css).toContain('#marker[data-armed] .mk-bar .ib:not([data-rest]):not(:first-child)::after{left:-.125rem}');
    // The gap between two buttons of the bar is what the armed button reaches across.
    expect(css).toMatch(/#marker \.mk-bar\{[^}]*gap:\.125rem/);
    // Under a finger the gap is 8 px and each field reaches 4 px into it: the armed one reaches all 8, by rows
    // that stand in the finger's own block after the rows they outweigh, and outside the film.
    const finger = css.slice(css.indexOf('@media (pointer:coarse){#app:not(.film) #marker .mk-bar{gap:8px;'));
    const block = finger.slice(0, finger.indexOf('}}') + 2);
    expect(block).toContain('#app:not(.film) #marker .mk-bar .ib::after{top:0;bottom:0;left:-4px;right:-4px}');
    expect(block).toContain('#app:not(.film) #marker[data-armed] .mk-bar .ib:not([data-rest]):not(:last-child)::after{right:-8px}');
    expect(block).toContain('#app:not(.film) #marker[data-armed] .mk-bar .ib:not([data-rest]):not(:first-child)::after{left:-8px}');
  });

  it('draws a resting button faint, as the page draws a button that is not to be had, and leaves it to the keys', () => {
    expect(css).toContain('#marker[data-armed] .mk-bar .ib[data-rest]{opacity:.38}');
    expect(css).toContain('button:disabled,button[aria-disabled="true"]{opacity:.38;cursor:default}');
    // Nothing takes the focus or the keys from it: no row hides it, and none of the armed rows names :disabled.
    expect(css).not.toMatch(/#marker\[data-armed\][^{]*:disabled/);
    expect(css).not.toMatch(/#marker\[data-armed\][^{]*\{[^}]*(display:none|visibility:hidden)/);
  });

  it('draws a resting button whole while it holds the keys\' focus: there it acts (ruling (1620), 2)', () => {
    const faint = '#marker[data-armed] .mk-bar .ib[data-rest]{opacity:.38}';
    const whole = '#marker[data-armed] .mk-bar .ib[data-rest]:focus-visible{opacity:1}';
    expect(css).toContain(whole);
    // The whole row stands after the faint one and names one thing more, so it outweighs it; it is the keys' focus
    // alone (never :hover, never :focus of a pointer's press), and it gives the button no pointer.
    expect(css.indexOf(whole)).toBeGreaterThan(css.indexOf(faint));
    expect(css).not.toMatch(/#marker\[data-armed\] \.mk-bar \.ib\[data-rest\]:(hover|focus|active)\{/);
    expect(css).not.toMatch(/#marker\[data-armed\] \.mk-bar \.ib\[data-rest\][^{]*\{[^}]*pointer-events:auto/);
  });

  it('adds no row under the film', () => {
    expect(css).not.toMatch(/#app\.film[^{]*\[data-armed\]/);
  });

  it('leaves the keys as they were: Delete still removes the selected ornament through the button\'s own action', () => {
    expect(mount).toContain("act($('#marker [data-a=\"sel-remove\"]'));");
  });
});
