import { afterEach, describe, expect, it } from 'vitest';
import { farRule, LOOK_WITH_ALL, LOOK_TRIALS, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { farOfOne } from '../src/world/lights/pool';

const FAR = lookSettings.lights.far;
const CARRY = lookSettings.lights.carry;

afterEach(() => {
  setLook('carry', false);
});

describe('the far light carried further between the bulbs: a trial behind the word carry', () => {
  it('is a trial word that is off, and no word of all turns it on', () => {
    expect(LOOK_TRIALS).toContain('carry');
    lookFromAddress('?look=all');
    expect(lookOn('carry')).toBe(false);
    for (const word of LOOK_WITH_ALL) setLook(word, false);
  });

  it('with the word off the rule is the lights own, the very same', () => {
    expect(farRule()).toBe(FAR);
  });

  it('with the word on the rule holds the carry in place of its own numbers and the rest as it was', () => {
    setLook('carry', true);
    const rule = farRule();
    expect(rule).not.toBe(FAR);
    expect(rule).toMatchObject(CARRY);
    for (const key of ['cell', 'core', 'wood', 'edge', 'hue'] as const) expect(rule[key]).toBe(FAR[key]);
    // The lights' own rule is not written over.
    expect(FAR.fade).not.toBe(CARRY.fade);
    setLook('carry', false);
    expect(farRule()).toBe(FAR);
  });

  it('carries further and thins slower than the lights own rule, and moves no other number', () => {
    expect(CARRY.reach).toBeGreaterThan(FAR.reach);
    expect(CARRY.fade).toBeGreaterThan(FAR.fade);
    expect(Object.keys(CARRY).sort()).toEqual(['fade', 'needle', 'reach', 'through']);
  });

  it('one bulb far light: the same with the word off, more between the bulbs with it on, none past its reach', () => {
    const near = 0.05 * 0.05;
    const between = 0.3 * 0.3;
    const off = [farOfOne(near), farOfOne(between), farOfOne(FAR.reach * FAR.reach * 1.01)];
    expect(off[2]).toBe(0);
    setLook('carry', true);
    const on = [farOfOne(near), farOfOne(between), farOfOne(CARRY.reach * CARRY.reach * 1.01)];
    expect(on[1]!).toBeGreaterThan(off[1]!);
    expect(on[0]! / off[0]!).toBeLessThan(on[1]! / off[1]!);
    expect(on[2]).toBe(0);
    setLook('carry', false);
    expect([farOfOne(near), farOfOne(between)]).toEqual(off.slice(0, 2));
  });
});
