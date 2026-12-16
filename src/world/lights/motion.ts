// The motions that read (the look word `showmotion`, a trial that is off: decision (785), point 5).
// Without the word a bulb's light under a motion is the stand-in's own (standin.ts, motionLevel): a twinkling bulb
// dims to 15% for an eighth of its time, a chase is a head over bulbs at 25%, a fade breathes from 30% to 100%.
// A strand burns past white, so none of them is seen. With the word each goes near to dark and is seen.
import * as exact from '../../core/exact';
import { lookOn, lookSettings } from '../../core/lookSettings';
import { hash01 } from '../../core/random';
import { motionLevel } from './standin';

/** How bright bulb `i` is at time `t` (seconds) under a motion, from 0 to 1. A function of time only. */
export function shownLevel(motion: string, i: number, along: number, t: number): number {
  if (!lookOn('showmotion')) return motionLevel(motion, i, along, t);
  const T = lookSettings.lights.motionTrial;
  if (motion === 'twinkle') {
    const wave = exact.sin(Math.PI * 2 * (t * (T.twinkle.rate[0] + (T.twinkle.rate[1] - T.twinkle.rate[0]) * hash01(i, 12)) + hash01(i, 11)));
    const off = Math.min(1, Math.max(0, (wave - T.twinkle.from) / T.twinkle.over));
    return 1 - (1 - T.twinkle.least) * off * off * (3 - 2 * off);
  }
  if (motion === 'fade') return T.fade.least + (1 - T.fade.least) * (0.5 + 0.5 * exact.cos((Math.PI * 2 * t) / T.fade.seconds));
  if (motion === 'chase') {
    const head = t / T.chase.seconds - Math.floor(t / T.chase.seconds);
    const gap = Math.abs(along - head);
    const d = Math.min(gap, 1 - gap) / T.chase.wide;
    return T.chase.least + (1 - T.chase.least) * exact.exp(-d * d);
  }
  return 1;
}
