// The loops take the light (decision (1014), point 4): the broad sheen on the band and on the bow together. By
// decision (1034), point 1, it is ON BY DEFAULT; sheen=off draws a ribbon as before it, and sheen=broad the band's
// sheen alone. Here: the default is pinned, a ribbon carries a lift of 0 where it is turned off, the block is one that is not run at 0, the band's line is left as it was, and the numbers are
// in order. The picture itself is judged in a browser, not here.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ribbonMaterial } from '../src/world/trim/giftRibbon';
import { trimLight } from '../src/world/trim/light';
import { SHEEN_LOOPS_ON, setSheenBroad, setSheenLoops, sheenBroad, sheenLoops, sheenLoopsFromAddress, sheenOffFromAddress, trimSettings } from '../src/world/trim/trimSettings';

const text = readFileSync(new URL('../src/world/trim/giftRibbon.ts', import.meta.url), 'utf8');
const made = (): Record<string, THREE.IUniform> => ribbonMaterial(trimLight({ lowest: 0.32 }), '#b3121c').uniforms;
const G = trimSettings.gifts;
const two = (u: THREE.IUniform | undefined): [number, number] => [(u!.value as THREE.Vector2).x, (u!.value as THREE.Vector2).y];
const knee = (u: THREE.IUniform | undefined): number => (u!.value as THREE.Vector3).z;

afterEach(() => {
  setSheenLoops(null);
  setSheenBroad(null);
});

describe('the loops take the light: the word', () => {
  it('is on by default where nothing says otherwise: decision (1034), point 1', () => {
    expect(SHEEN_LOOPS_ON).toBe(true);
    expect(sheenLoops()).toBe(true);
    expect(sheenBroad()).toBe(false);
    expect(two(made().uSheenBow)).toEqual([G.sheenLoops.lift, G.sheenLoops.share]);
    expect(knee(made().uSheenBow)).toBe(G.sheenLoops.lit);
    expect(two(made().uSheenBroad)).toEqual([G.sheenBroad.share, G.sheenBroad.wide]);
  });

  it('keeps a word that turns it off, said only by sheen=off', () => {
    expect(sheenOffFromAddress('?sheen=off')).toBe(true);
    expect(sheenOffFromAddress('?scene=blockout&sheen=off&look=all')).toBe(true);
    for (const other of ['', '?sheen', '?sheen=', '?sheen=Off', '?sheen=no', '?sheen=broad', '?sheen=loops', '?off=sheen', '?look=all']) expect(sheenOffFromAddress(other)).toBe(false);
  });

  it('still knows its own word, said only by sheen=loops', () => {
    expect(sheenLoopsFromAddress('?sheen=loops')).toBe(true);
    expect(sheenLoopsFromAddress('?scene=blockout&sheen=loops&look=all')).toBe(true);
    for (const other of ['', '?sheen', '?sheen=', '?sheen=broad', '?sheen=Loops', '?loops=sheen', '?bow=soft', '?look=all']) expect(sheenLoopsFromAddress(other)).toBe(false);
  });

  it('gives a bow a lift of 0 and a band a share of 0 where the hand turns it off, and by the hand on, their numbers', () => {
    setSheenLoops(false);
    expect(two(made().uSheenBow)).toEqual([0, 0]);
    expect(two(made().uSheenBroad)[0]).toBe(0);
    setSheenLoops(true);
    expect(sheenBroad()).toBe(false);
    expect(two(made().uSheenBow)).toEqual([G.sheenLoops.lift, G.sheenLoops.share]);
    expect(knee(made().uSheenBow)).toBe(G.sheenLoops.lit);
    expect(two(made().uSheenBroad)).toEqual([G.sheenBroad.share, G.sheenBroad.wide]);
    setSheenLoops(false);
    expect(two(made().uSheenBow)).toEqual([0, 0]);
  });

  it('leaves a bow out where the band alone is asked for, and both where that hand says off', () => {
    setSheenBroad(true);
    expect(sheenLoops()).toBe(false);
    expect(two(made().uSheenBow)).toEqual([0, 0]);
    expect(two(made().uSheenBroad)[0]).toBe(G.sheenBroad.share);
    setSheenBroad(false);
    expect(sheenLoops()).toBe(false);
    expect(two(made().uSheenBow)).toEqual([0, 0]);
    expect(two(made().uSheenBroad)[0]).toBe(0);
  });

  it('keeps its numbers in order: a lift over one and under the band over the bow, a share as the band has', () => {
    expect(G.sheenLoops.lift).toBeGreaterThan(1);
    expect(G.sheenLoops.lift).toBeLessThanOrEqual(G.ribbon.body / G.bow.satin.body);
    expect(G.sheenLoops.share).toBeGreaterThan(0);
    expect(G.sheenLoops.share).toBeLessThan(1);
    // The lift is whole from a lit colour under the hold's first number: over it the hold alone rules.
    expect(G.sheenLoops.lit).toBeGreaterThan(0);
    expect(G.sheenLoops.lit).toBeLessThan(G.ribbonWoven.hold[0]);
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
    const { lift, lit } = G.sheenLoops;
    // The shader's own line, in numbers: the lift is whole from lit on and falls off evenly to none in the dark.
    expect(text.includes('      float lifted = top * (1.0 + (uSheenBow.x - 1.0) * min(top / uSheenBow.z, 1.0));')).toBe(true);
    const lifted = (top: number): number => top * (1 + (lift - 1) * Math.min(top / lit, 1));
    expect(lifted(0)).toBe(0);
    expect(lifted(lit)).toBeCloseTo(lift * lit, 12);
    expect(lifted(lit / 2)).toBeCloseTo((lit / 2) * (1 + (lift - 1) / 2), 12);
    expect(held(lifted(0.02))).toBe(lifted(0.02));
    for (const top of [0.01, 0.04, 0.1, 0.2, 0.5, 1]) {
      expect(held(lifted(top))).toBeLessThan(to);
      expect(held(lifted(top))).toBeGreaterThan(held(top));
      expect(lifted(top * 1.1)).toBeGreaterThan(lifted(top));
    }
    // Far over the hold the rule stands at its second number, to the last place of a number, and no higher.
    expect(held(lifted(4))).toBeLessThanOrEqual(to);
  });
});
