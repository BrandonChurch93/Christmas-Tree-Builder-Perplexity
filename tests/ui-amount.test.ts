import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/core/config';
import { CANDLE, amountForBulb, lightStops, stopOf } from '../src/ui/amount';

const cat = loadConfig().catalogue;
const strand = cat.bulbs.find((b) => b.id !== CANDLE)!.id;

describe('the stops of the amount slider', () => {
  it('are 0 and then the light amounts for a strand bulb, and the candle amounts for the Candle bulb', () => {
    const lights = lightStops(cat, strand);
    expect(lights[0]).toBe(0);
    expect(lights[1]).toBe(cat.lightAmount.min);
    expect(lights[lights.length - 1]).toBe(cat.lightAmount.max);
    expect(lights.length).toBe(2 + (cat.lightAmount.max - cat.lightAmount.min) / cat.lightAmount.step);
    const candles = lightStops(cat, CANDLE);
    expect(candles[0]).toBe(cat.candleAmount.min);
    expect(candles[candles.length - 1]).toBe(cat.candleAmount.max);
    expect(candles.every((n, i) => i === 0 || n - candles[i - 1]! === cat.candleAmount.step)).toBe(true);
    expect(cat.bulbs.some((b) => b.id === CANDLE)).toBe(true);
  });

  it('hold every theme and both defaults on a stop', () => {
    for (const t of cat.themes) expect(lightStops(cat, t.bulb), t.id).toContain(t.lights);
    expect(lightStops(cat, strand)).toContain(cat.lightAmount.default);
    expect(lightStops(cat, CANDLE)).toContain(cat.candleAmount.default);
  });

  it('keep the place between Sparse and Lavish when the bulb changes between a strand and candles', () => {
    const lights = lightStops(cat, strand);
    const candles = lightStops(cat, CANDLE);
    expect(amountForBulb(cat, strand, CANDLE, lights[0]!)).toBe(candles[0]);
    expect(amountForBulb(cat, strand, CANDLE, lights[lights.length - 1]!)).toBe(candles[candles.length - 1]);
    expect(amountForBulb(cat, CANDLE, strand, candles[0]!)).toBe(lights[0]);
    expect(amountForBulb(cat, CANDLE, strand, candles[candles.length - 1]!)).toBe(lights[lights.length - 1]);
    // There and back from candles lands on the same stop, and the place never moves by more than half a stop.
    for (const n of candles) {
      const there = amountForBulb(cat, CANDLE, strand, n);
      expect(lights).toContain(there);
      expect(amountForBulb(cat, strand, CANDLE, there)).toBe(n);
      expect(Math.abs(stopOf(lights, there) / (lights.length - 1) - stopOf(candles, n) / (candles.length - 1))).toBeLessThanOrEqual(0.5 / (lights.length - 1) + 1e-9);
    }
    // Between two strand bulbs the amount stays.
    const other = cat.bulbs.find((b) => b.id !== CANDLE && b.id !== strand)!.id;
    for (const n of lights) expect(amountForBulb(cat, strand, other, n)).toBe(n);
  });

  it('puts an amount that is off the stops on the nearest one', () => {
    const lights = lightStops(cat, strand);
    expect(lights[stopOf(lights, cat.lightAmount.min + 1)]).toBe(cat.lightAmount.min);
    expect(lights[stopOf(lights, -5)]).toBe(0);
    expect(lights[stopOf(lights, cat.lightAmount.max * 2)]).toBe(cat.lightAmount.max);
  });
});
