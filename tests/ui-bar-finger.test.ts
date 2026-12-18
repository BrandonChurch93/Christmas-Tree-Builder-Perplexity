// Decisions (1307), 4 and (1314), 4.a: under a finger the bar of Move, Copy and Remove gave its middle button a
// touch over 34 px only. At a coarse pointer each of the three is the least touch size itself, 8 px apart.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';

const css = readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8');
const block = css.slice(css.indexOf('@media (pointer:coarse){#app:not(.film) #marker .mk-bar{'));
const rule = block.slice(0, block.indexOf('}}') + 2);

describe('the bar of three under a finger (decision (1314), 4.a)', () => {
  it('draws each button at the least touch size, 8 px from its neighbour', () => {
    expect(raw.screens.minTouchPx).toBe(44);
    expect(rule).toContain('#app:not(.film) #marker .mk-bar{gap:8px;height:calc(var(--touch,2.75rem) + .25rem)}');
    expect(rule).toContain('#app:not(.film) #marker .mk-bar .ib{width:var(--touch,2.75rem);height:var(--touch,2.75rem)}');
  });
  it('gives the gap to the nearer button: the fields meet at its middle and do not overlap', () => {
    expect(rule).toContain('#app:not(.film) #marker .mk-bar .ib::after{top:0;bottom:0;left:-4px;right:-4px}');
    expect(rule).toContain('.ib:first-child::after{left:-6px}');
    expect(rule).toContain('.ib:last-child::after{right:-6px}');
  });
  it('is for a coarse pointer alone and never the film: the drawn bar of a mouse and of the film stays', () => {
    expect(css.split('@media (pointer:coarse){#app:not(.film) #marker').length - 1).toBe(1);
    expect(rule.split('#marker').length - 1).toBe(rule.split('#app:not(.film) #marker').length - 1);
    expect(css).toContain('#marker .mk-bar .ib{width:2rem;height:2rem}');
    expect(css).toContain('gap:.125rem;height:2.5rem;padding:0 .25rem;');
  });
});
