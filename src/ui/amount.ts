// The stops of the amount slider on the Lights step, from the config and never typed (config/showcase.json).
// For a strand bulb: 0, which reads as no lights, then `catalogue.lightAmount` from its least to its most by its
// step. For the Candle bulb: `catalogue.candleAmount`. The slider runs over the stops by their place, so when the
// bulb changes between a strand bulb and candles it keeps its place between Sparse and Lavish and the count follows.
import type { Config } from '../core/config';

type Cat = Pick<Config['catalogue'], 'lightAmount' | 'candleAmount'>;

/** The bulb whose amount is counted in candles. */
export const CANDLE = 'candle';

const range = (r: { min: number; max: number; step: number }): number[] => {
  const out: number[] = [];
  for (let n = r.min; n <= r.max; n += r.step) out.push(n);
  return out;
};

/** Every amount the slider can show for a bulb, from the fewest to the most. */
export function lightStops(cat: Cat, bulb: string): number[] {
  return bulb === CANDLE ? range(cat.candleAmount) : [0, ...range(cat.lightAmount)];
}

/** The place of an amount among the stops: the stop nearest to it, the lower one when two are as near. */
export function stopOf(stops: readonly number[], amount: number): number {
  let best = 0;
  for (let i = 1; i < stops.length; i++) if (Math.abs(stops[i]! - amount) < Math.abs(stops[best]! - amount)) best = i;
  return best;
}

/** The amount after the bulb changes: the stop of the new bulb at the same share of the way from Sparse to Lavish. */
export function amountForBulb(cat: Cat, from: string, to: string, amount: number): number {
  const was = lightStops(cat, from);
  const now = lightStops(cat, to);
  if ((from === CANDLE) === (to === CANDLE)) return now[stopOf(now, amount)]!;
  const share = was.length > 1 ? stopOf(was, amount) / (was.length - 1) : 0;
  return now[Math.round(share * (now.length - 1))]!;
}
