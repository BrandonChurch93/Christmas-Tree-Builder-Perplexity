// The loops take the light (decision (1014), point 4): one trial behind the word sheen=loops, which is off. It is
// the broad sheen on the band and on the bow together. Here: the word is off unless said, a ribbon carries a lift
// of 0 without it, the block is one that is not run at 0, the band's line is left as it was, and the numbers are
// in order. The picture itself is judged in a browser, not here.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ribbonMaterial } from '../src/world/trim/giftRibbon';
import { trimLight } from '../src/world/trim/light';
import { setSheenBroad, setSheenLoops, sheenBroad, sheenLoops, sheenLoopsFromAddress, trimSettings } from '../src/world/trim/trimSettings';

const text = readFileSync(new URL('../src/world/trim/giftRibbon.ts', import.meta.url), 'utf8');
const made = (): Record<string, THREE.IUniform> => ribbonMaterial(trimLight({ lowest: 0.32 }), '#b3121c').uniforms;
const G = trimSettings.gifts;
const two = (u: THREE.IUniform | undefined): [number, number] => [(u!.value as THREE.Vector2).x, (u!.value as THREE.Vector2).y];

afterEach(() => {
  setSheenLoops(null);
  setSheenBroad(null);
});

describe('the loops take the light: the word', () => {
  it('is off where nothing says it, and only sheen=loops says it', () => {
    expect(sheenLoops()).toBe(false);
    expect(sheenLoopsFromAddress('?sheen=loops')).toBe(true);
    expect(sheenLoopsFromAddress('?scene=blockout&sheen=loops&look=all')).toBe(true);
    for (const other of ['', '?sheen', '?sheen=', '?sheen=broad', '?sheen=Loops', '?loops=sheen', '?bow=soft', '?look=all']) expect(sheenLoopsFromAddress(other)).toBe(false);
  });

  it('gives a bow a lift of 0 without the word, and with it the band its sheen and the bow its numbers', () => {
    expect(two(made().uSheenBow)).toEqual([0, 0]);
    expect(two(made().uSheenBroad)[0]).toBe(0);
    setSheenLoops(true);
    expect(sheenBroad()).toBe(false);
    expect(two(made().uSheenBow)).toEqual([G.sheenLoops.lift, G.sheenLoops.share]);
    expect(two(made().uSheenBroad)).toEqual([G.sheenBroad.share, G.sheenBroad.wide]);
    setSheenLoops(false);
    expect(two(made().uSheenBow)).toEqual([0, 0]);
  });

  it('leaves a bow out where the band alone is asked for', () => {
    setSheenBroad(true);
    expect(two(made().uSheenBow)).toEqual([0, 0]);
    expect(two(made().uSheenBroad)[0]).toBe(G.sheenBroad.share);
  });

  it('keeps its numbers in order: a lift over one and under the band over the bow, a share as the band has', () => {
    expect(G.sheenLoops.lift).toBeGreaterThan(1);
    expect(G.sheenLoops.lift).toBeLessThanOrEqual(G.ribbon.body / G.bow.satin.body);
    expect(G.sheenLoops.share).toBeGreaterThan(0);
    expect(G.sheenLoops.share).toBeLessThan(1);
  });
});

describe('the loops take the light: the text', () => {
  it('is one block in the woven branch, on a bow alone, not run at a lift of 0, before the last line', () => {
    const gate = '    if (uSheenBow.x > 0.0 && bow > 0.5) {';
    expect(text.split(gate).length - 1).toBe(1);
    const at = text.indexOf(gate);
    expect(at).toBeGreaterThan(text.indexOf('    woven *= 1.0 + (uSheenBroad.x * (1.0 - bow))'));
    expect(at).toBeLessThan(text.indexOf('    colour.rgb += lit * (uWoven.x * (woven - 1.0));'));
    // Outside its gate the bow's numbers are read nowhere.
    expect(text.slice(0, at).includes('uSheenBow.')).toBe(false);
    expect(text.slice(text.indexOf('    }', at)).includes('uSheenBow.')).toBe(false);
  });

  it('holds a lifted colour by the band rule: whole under the first number, never over the second', () => {
    const [from, to] = G.ribbonWoven.hold;
    const held = (top: number): number => (top < from ? top : from + (to - from) * (1 - Math.exp(-(top - from) / (to - from))));
    const lift = G.sheenLoops.lift;
    expect(held(lift * 0.05)).toBe(lift * 0.05);
    for (const top of [0.1, 0.2, 0.5, 1]) {
      expect(held(lift * top)).toBeLessThan(to);
      expect(held(lift * top)).toBeGreaterThan(held(top));
    }
    // Far over the hold the rule stands at its second number, to the last place of a number, and no higher.
    expect(held(lift * 4)).toBeLessThanOrEqual(to);
  });
});
