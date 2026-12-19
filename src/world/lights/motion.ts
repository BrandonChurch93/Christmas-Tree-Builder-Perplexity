// The motions that read (the look word `showmotion`, a trial that is off: decision (785), point 5).
// Without the word a bulb's light under a motion is the stand-in's own (standin.ts, motionLevel): a twinkling bulb
// dims to 15% for an eighth of its time, a chase is a head over bulbs at 25%, a fade breathes from 30% to 100%.
// A strand burns past white, so none of them is seen. With the word each goes near to dark and is seen.
import * as THREE from 'three';
import * as exact from '../../core/exact';
import { lookOn, lookSettings } from '../../core/lookSettings';
import { hash01 } from '../../core/random';
import { motionLevel } from './standin';
import { BULB_FLOATS, type Strand } from './strand';

/**
 * The sparkle (lookSettings.lights.sparkle): the strand low and steady, a few bulbs a step flashing to full. A
 * function of the bulb's number and the time alone. The step is counted a millionth of a step late, so a frame that
 * stands on a step's edge (every third frame at 30 a second) falls in the same step on every machine. `top` is the
 * level of a flash: 1, but for the light a flashing lamp throws under the word `sparkletwo` (thrownOf).
 */
export function sparkleLevel(i: number, t: number, low: number = lookSettings.lights.sparkle.low, top = 1): number {
  const S = lookSettings.lights.sparkle;
  const at = t / S.seconds + 1e-6;
  const step = Math.floor(at);
  if (hash01(i, 977, step) >= S.share) return low;
  const gone = at - step;
  if (gone <= S.hold) return top;
  const fall = Math.min(1, (gone - S.hold) / (1 - S.hold));
  return top - (top - low) * fall * fall * (3 - 2 * fall);
}

/**
 * True where the sparkle goes by its own numbers (lookSettings.lights.sparkleTwo): the motion is the sparkle and
 * the word `sparkletwo` is on. A kept frame (`kept`: a film frame or a still, the pool's `whole`) draws the sparkle
 * as the live page does (decision (1719), point 1): the app's own photo of a visitor's tree is such a frame, and
 * it is to show the fir the visitor was looking at. `kept` is handed in as before and not read: no film shot
 * draws the sparkle (src/film/looks.ts), so no film frame moves by it.
 */
export function sparkleApart(motion: string, kept = false): boolean {
  void kept;
  return motion === 'sparkle' && lookOn('sparkletwo');
}

/**
 * How bright the lamp itself burns (its glass near and far, its socket, its glow). It is shownLevel, to the bit,
 * but under the word `sparkletwo` on the sparkle: there a resting lamp stands at sparkleTwo.lamp.
 */
export function lampLevel(motion: string, i: number, along: number, t: number, kept = false): number {
  return sparkleApart(motion, kept) ? sparkleLevel(i, t, lookSettings.lights.sparkleTwo.lamp) : shownLevel(motion, i, along, t);
}

/**
 * What the pool takes of a strand (the lamps' light thrown on the fir and on what hangs in it). Without the trial
 * word `sparkletwo`, or on any motion but the sparkle, it is the lamps' own colours, the very list (`own`), and
 * nothing is made or written here. With the word on the sparkle it is a list of its own: each lamp's colour of
 * `set` times `scale` times the sparkle's level with sparkleTwo.thrown for the resting level and sparkleTwo.flash
 * for a flash (decision (1674), point 4); the lamp's own flash is 1.
 * The pool tells a new list by its count of writings, so the two lists' counts are kept apart and rising.
 */
export function thrownOf(strand: Strand, own: () => THREE.InstancedBufferAttribute | null): { tell(motion: string, t: number, scale: number, set: readonly THREE.Color[], kept?: boolean): void; colours(): THREE.InstancedBufferAttribute | null; knee(): number } {
  let thrown: THREE.InstancedBufferAttribute | null = null;
  let apart = false;
  let peak = 0;
  const c = new THREE.Color();
  return {
    tell(motion, t, scale, set, kept = false) {
      apart = sparkleApart(motion, kept);
      const mine = own();
      if (!apart) {
        if (thrown && mine && mine.version <= thrown.version) mine.version = thrown.version + 1;
        return;
      }
      thrown ??= new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, strand.count) * 3), 3);
      const { thrown: low, flash } = lookSettings.lights.sparkleTwo;
      peak = 0;
      for (const one of set) peak = Math.max(peak, one.r, one.g, one.b);
      peak *= scale;
      for (let i = 0; i < strand.count; i += 1) c.copy(set[i % set.length]!).multiplyScalar(scale * sparkleLevel(i, t, low, flash)).toArray(thrown.array, i * 3);
      thrown.version = Math.max(thrown.version, mine ? mine.version : 0) + 1;
    },
    colours: () => (apart && thrown ? thrown : own()),
    knee: () => (apart ? peak * lookSettings.lights.sparkleTwo.knee : 0),
  };
}

/** How bright bulb `i` is at time `t` (seconds) under a motion, from 0 to 1. A function of time only. */
export function shownLevel(motion: string, i: number, along: number, t: number): number {
  if (motion === 'sparkle') return sparkleLevel(i, t);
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

/**
 * What a strand gives the room at a time (decision (792), point 5): `level`, the mean over its drawn bulbs of the
 * motion's level, and `colour`, the mean of those bulbs' colours, each weighed by its level, linear. A function of
 * the lights' clock of the frame alone: nothing is kept from the frame before, so the same frame gives the same
 * numbers. `colours` is the set the strand repeats, `range` the part of the strand that is drawn (as setShown
 * takes it). With no bulb drawn the level is 0 and the colour black; with every drawn bulb at 0 the colour is the
 * plain mean of their colours.
 */
export function strandLightAt(strand: Strand, colours: readonly THREE.Color[], motion: string, t: number, range: readonly [number, number] = [0, 1], colour: THREE.Color = new THREE.Color()): { level: number; colour: THREE.Color } {
  let drawn = 0;
  let sum = 0;
  let r = 0;
  let g = 0;
  let b = 0;
  let pr = 0;
  let pg = 0;
  let pb = 0;
  const many = colours.length;
  for (let i = 0; i < strand.count; i += 1) {
    const along = strand.bulbs[i * BULB_FLOATS + 3]!;
    if (along < range[0] || along >= range[1]) continue;
    const k = shownLevel(motion, i, along, t);
    drawn += 1;
    sum += k;
    if (many === 0) continue;
    const c = colours[i % many]!;
    r += c.r * k;
    g += c.g * k;
    b += c.b * k;
    pr += c.r;
    pg += c.g;
    pb += c.b;
  }
  if (drawn === 0) return { level: 0, colour: colour.setRGB(0, 0, 0) };
  if (sum > 0) colour.setRGB(r / sum, g / sum, b / sum);
  else colour.setRGB(pr / drawn, pg / drawn, pb / drawn);
  return { level: sum / drawn, colour };
}
