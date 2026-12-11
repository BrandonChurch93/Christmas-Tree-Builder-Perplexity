// Easing and drift (src/app/easing.ts): the glide to where a gesture aims, the sway of a tree left alone, and neither
// under reduced motion.
import { describe, expect, it } from 'vitest';
import {
  DRIFT_AFTER,
  DRIFT_IN,
  DRIFT_OUT,
  DRIFT_PERIOD,
  DRIFT_TURN,
  GLIDE_TIME,
  NO_REST,
  aimAt,
  atRest,
  createEaser,
  driftShare,
  driftTurn,
  glided,
  resting,
  shortWay,
  shownOf,
  touched,
  type Glide,
} from '../src/app/easing';
import { TILT_MAX, TILT_MIN, type View } from '../src/app/view';

const view = (turn = 0, tilt = 0, closer = 0): View => ({ step: 'Themes', selected: null, lightsOut: false, photo: false, photoFrame: 'Wide', turn, tilt, closer });
const FRAME = 1 / 60;

describe('the shorter way round', () => {
  it('crosses the seam of the round and never goes more than half of it', () => {
    expect(shortWay(350, 10)).toBe(20);
    expect(shortWay(10, 350)).toBe(-20);
    expect(shortWay(0, 179)).toBe(179);
    expect(shortWay(0, 180)).toBe(-180);
    expect(shortWay(90, 90)).toBe(0);
  });
});

describe('a glide', () => {
  it('rests where it aims', () => {
    const g = atRest(view(175.84615384615384, -2.5, 0.3));
    expect(resting(g)).toBe(true);
    expect(shownOf(g)).toEqual({ turn: 175.84615384615384, tilt: -2.5, closer: 0.3 });
  });

  it('leaves the picture where it is when the aim moves', () => {
    const a = aimAt(atRest({ turn: 350, tilt: 2, closer: 0.2 }), { turn: 10, tilt: -4, closer: 0.6 });
    expect(resting(a)).toBe(false);
    const s = shownOf(a);
    expect(s.turn).toBeCloseTo(350, 9);
    expect(s.tilt).toBeCloseTo(2, 9);
    expect(s.closer).toBeCloseTo(0.2, 9);
    // The same on the way: a second aim does not move what is shown.
    const mid = glided(a, 0.05);
    const was = shownOf(mid);
    const now = shownOf(aimAt(mid, { turn: 40, tilt: 5, closer: 0.1 }));
    expect(shortWay(was.turn, now.turn)).toBeCloseTo(0, 9);
    expect(now.tilt).toBeCloseTo(was.tilt, 9);
    expect(now.closer).toBeCloseTo(was.closer, 9);
  });

  it('covers all but 1/e of what is left in its time, and the same in one step as in many', () => {
    const g = aimAt(atRest({ turn: 0, tilt: 0, closer: 0 }), { turn: 90, tilt: 10, closer: 1 });
    const h = glided(g, GLIDE_TIME);
    expect(h.turn).toBeCloseTo(-90 / Math.E, 9);
    expect(h.tilt).toBeCloseTo(-10 / Math.E, 9);
    expect(h.closer).toBeCloseTo(-1 / Math.E, 9);
    const once = glided(g, 0.2);
    let many: Glide = g;
    for (let i = 0; i < 20; i++) many = glided(many, 0.01);
    expect(many.turn).toBeCloseTo(once.turn, 9);
    expect(many.tilt).toBeCloseTo(once.tilt, 9);
    expect(many.closer).toBeCloseTo(once.closer, 9);
    // Nearer the aim at every step, and never past it.
    const s0 = shownOf(g);
    const s1 = shownOf(h);
    const s2 = shownOf(once);
    expect(s0.turn).toBeLessThan(s1.turn);
    expect(s1.turn).toBeLessThan(s2.turn);
    expect(s2.turn).toBeLessThan(90);
    expect(s2.closer).toBeLessThan(1);
  });

  it('lands on its aim to the last digit', () => {
    const aim = { turn: 175.84615384615384, tilt: -2.5, closer: 0.3 };
    let g = aimAt(atRest({ turn: 10.1, tilt: 3.3, closer: 0.7 }), aim);
    for (let i = 0; i < 180; i++) g = glided(g, FRAME);
    expect(resting(g)).toBe(true);
    const s = shownOf(g);
    expect(s.turn).toBe(aim.turn);
    expect(s.tilt).toBe(aim.tilt);
    expect(s.closer).toBe(aim.closer);
    expect(resting(glided(aimAt(atRest({ turn: 0, tilt: 0, closer: 0 }), aim), 60))).toBe(true);
  });

  it('goes the way the turn was made, across the seam and past half a round', () => {
    const seam = aimAt(atRest({ turn: 350, tilt: 0, closer: 0 }), { turn: 10, tilt: 0, closer: 0 });
    expect(seam.turn).toBe(-20);
    const half = shownOf(glided(seam, GLIDE_TIME * Math.log(2)));
    expect(shortWay(half.turn, 10)).toBeCloseTo(10, 6);
    let g = atRest({ turn: 0, tilt: 0, closer: 0 });
    for (const turn of [90, 180, 270]) g = aimAt(g, { turn, tilt: 0, closer: 0 });
    expect(g.turn).toBe(-270);
    expect(shownOf(glided(g, GLIDE_TIME * Math.log(2))).turn).toBeCloseTo(135, 6);
  });

  it('stays inside the limits of the view on the way', () => {
    const ends = [
      { turn: 0, tilt: TILT_MIN, closer: 0 },
      { turn: 359.9, tilt: TILT_MAX, closer: 1 },
      { turn: 181, tilt: 0.1, closer: 0.0001 },
    ];
    let g = atRest(ends[0]!);
    for (let i = 0; i < 900; i++) {
      if (i % 7 === 0) g = aimAt(g, ends[(i / 7) % 3]!);
      g = glided(g, FRAME);
      const s = shownOf(g);
      expect(s.turn).toBeGreaterThanOrEqual(0);
      expect(s.turn).toBeLessThan(360);
      expect(s.tilt).toBeGreaterThanOrEqual(TILT_MIN);
      expect(s.tilt).toBeLessThanOrEqual(TILT_MAX);
      expect(s.closer).toBeGreaterThanOrEqual(0);
      expect(s.closer).toBeLessThanOrEqual(1);
    }
  });

  it('does not move in no time', () => {
    const g = aimAt(atRest({ turn: 0, tilt: 0, closer: 0 }), { turn: 15, tilt: 0, closer: 0 });
    expect(glided(g, 0)).toBe(g);
    expect(glided(g, -1)).toBe(g);
    expect(glided(g, Number.NaN)).toBe(g);
  });
});

describe('the drift', () => {
  it('waits, comes in slowly and stays', () => {
    expect(driftShare(NO_REST, 0)).toBe(0);
    expect(driftShare(NO_REST, DRIFT_AFTER)).toBe(0);
    expect(driftShare(NO_REST, DRIFT_AFTER + DRIFT_IN / 2)).toBeCloseTo(0.5, 12);
    expect(driftShare(NO_REST, DRIFT_AFTER + DRIFT_IN)).toBe(1);
    expect(driftShare(NO_REST, 1000)).toBe(1);
  });

  it('goes out from where it is when a hand comes back, without a jump, and waits again', () => {
    const r = touched(NO_REST, 20);
    expect(r).toEqual({ since: 20, from: 1 });
    expect(driftShare(r, 20)).toBe(1);
    expect(driftShare(r, 20 + DRIFT_OUT / 2)).toBeCloseTo(0.5, 12);
    expect(driftShare(r, 20 + DRIFT_OUT)).toBe(0);
    expect(driftShare(r, 20 + DRIFT_AFTER - 0.01)).toBe(0);
    expect(driftShare(r, 20 + DRIFT_AFTER + DRIFT_IN)).toBe(1);
    const again = touched(r, 20 + DRIFT_OUT / 2);
    expect(again.from).toBeCloseTo(0.5, 12);
    expect(driftShare(again, again.since + DRIFT_OUT / 4)).toBeCloseTo(0.25, 12);
    expect(touched(NO_REST, 3)).toEqual({ since: 3, from: 0 });
  });

  it('sways the tree a little to each side, once round in its period', () => {
    expect(driftTurn(5, 0)).toBe(0);
    expect(driftTurn(0, 1)).toBe(0);
    expect(driftTurn(DRIFT_PERIOD / 4, 1)).toBeCloseTo(DRIFT_TURN, 9);
    expect(driftTurn((3 * DRIFT_PERIOD) / 4, 0.5)).toBeCloseTo(-DRIFT_TURN / 2, 9);
    for (let i = 0; i < 200; i++) {
      const t = i * 0.37;
      expect(Math.abs(driftTurn(t, 1))).toBeLessThanOrEqual(DRIFT_TURN + 1e-12);
      expect(driftTurn(t + DRIFT_PERIOD, 1)).toBeCloseTo(driftTurn(t, 1), 9);
    }
  });
});

function fake(start: View | null) {
  const box = { v: start, plays: 0 };
  const host = {
    view: () => box.v,
    play: (n: View) => {
      expect(n.turn).toBeGreaterThanOrEqual(0);
      expect(n.turn).toBeLessThan(360);
      expect(n.tilt).toBeGreaterThanOrEqual(TILT_MIN);
      expect(n.tilt).toBeLessThanOrEqual(TILT_MAX);
      expect(n.closer).toBeGreaterThanOrEqual(0);
      expect(n.closer).toBeLessThanOrEqual(1);
      box.plays++;
      box.v = n;
    },
  };
  return { box, host };
}

describe('the easer of the live page', () => {
  it('glides to where a gesture aims, lands on it and then plays nothing', () => {
    const { box, host } = fake(view());
    const e = createEaser(host);
    e.frame(0, false);
    expect(box.plays).toBe(0);
    e.touch();
    e.show({ ...e.view()!, turn: 15, closer: 0.125 });
    expect(box.v!.turn).toBe(0);
    e.frame(FRAME, false);
    expect(box.v!.turn).toBeGreaterThan(0);
    expect(box.v!.turn).toBeLessThan(15);
    expect(box.v!.closer).toBeGreaterThan(0);
    expect(box.v!.closer).toBeLessThan(0.125);
    let t = FRAME;
    while (t < 2) e.frame((t += FRAME), false);
    expect(box.v!.turn).toBe(15);
    expect(box.v!.closer).toBe(0.125);
    expect(box.v!.step).toBe('Themes');
    const plays = box.plays;
    while (t < 5) e.frame((t += FRAME), false);
    expect(box.plays).toBe(plays);
  });

  it('gives a gesture the aim to start from, not the view on its way there, so quick steps add up', () => {
    const { box, host } = fake(view());
    const e = createEaser(host);
    e.frame(0, false);
    e.show({ ...e.view()!, turn: 15 });
    e.show({ ...e.view()!, turn: e.view()!.turn + 15 });
    e.frame(FRAME, false);
    expect(e.view()!.turn).toBe(30);
    expect(box.v!.turn).toBeLessThan(30);
    e.show({ ...e.view()!, turn: e.view()!.turn + 15 });
    let t = FRAME;
    while (t < 2) e.frame((t += FRAME), false);
    expect(box.v!.turn).toBe(45);
  });

  it('under reduced motion shows the aim at once and never drifts', () => {
    const { box, host } = fake(view());
    const e = createEaser(host);
    e.frame(0, true);
    e.show({ ...e.view()!, turn: 15, tilt: -2.5 });
    e.frame(FRAME, true);
    expect(box.v!.turn).toBe(15);
    expect(box.v!.tilt).toBe(-2.5);
    expect(box.plays).toBe(1);
    for (let t = 1; t < 90; t += 0.25) e.frame(t, true);
    expect(box.v!.turn).toBe(15);
    expect(box.plays).toBe(1);
    // Switched off again, the drift waits as after a hand on the tree: nothing shows at the next frames.
    for (let t = 90; t < 90 + DRIFT_AFTER; t += 0.25) e.frame(t, false);
    expect(box.v!.turn).toBe(15);
    expect(box.plays).toBe(1);
  });

  it('stops a sway at the very frame reduced motion is switched on', () => {
    const { box, host } = fake(view(40));
    const e = createEaser(host);
    let t = 0;
    for (; t < DRIFT_AFTER + DRIFT_IN + DRIFT_PERIOD / 4; t += FRAME) e.frame(t, false);
    expect(Math.abs(shortWay(40, box.v!.turn))).toBeGreaterThan(DRIFT_TURN * 0.5);
    e.frame((t += FRAME), true);
    expect(box.v!.turn).toBe(40);
    // And a glide on its way lands at that frame too.
    e.frame((t += FRAME), false);
    e.show({ ...e.view()!, turn: 100 });
    e.frame((t += FRAME), false);
    expect(box.v!.turn).toBeGreaterThan(40);
    expect(box.v!.turn).toBeLessThan(100);
    e.frame((t += FRAME), true);
    expect(box.v!.turn).toBe(100);
  });

  it('left alone, sways the tree a little, keeps the aim, and comes back without a jump when a hand returns', () => {
    const { box, host } = fake(view(40, 3, 0.2));
    const e = createEaser(host);
    let t = 0;
    let most = 0;
    for (; t < DRIFT_AFTER; t += FRAME) e.frame(t, false);
    expect(box.plays).toBe(0);
    for (; t < DRIFT_AFTER + DRIFT_IN + DRIFT_PERIOD; t += FRAME) {
      e.frame(t, false);
      most = Math.max(most, Math.abs(shortWay(40, box.v!.turn)));
      expect(box.v!.tilt).toBe(3);
      expect(box.v!.closer).toBe(0.2);
      expect(e.view()!.turn).toBe(40);
    }
    expect(most).toBeGreaterThan(DRIFT_TURN * 0.9);
    expect(most).toBeLessThanOrEqual(DRIFT_TURN + 1e-9);
    // A quarter of the way round the sway is at its widest: a hand comes back there.
    while ((t / DRIFT_PERIOD) % 1 < 0.2 || (t / DRIFT_PERIOD) % 1 > 0.3) e.frame((t += FRAME), false);
    expect(Math.abs(shortWay(40, box.v!.turn))).toBeGreaterThan(DRIFT_TURN * 0.9);
    e.touch();
    const end = t + DRIFT_OUT + 4 * FRAME;
    let was = box.v!.turn;
    while (t < end) {
      e.frame((t += FRAME), false);
      expect(Math.abs(shortWay(was, box.v!.turn))).toBeLessThan((DRIFT_TURN * FRAME) / DRIFT_OUT + 0.02);
      was = box.v!.turn;
    }
    expect(box.v!.turn).toBe(40);
    const plays = box.plays;
    for (let i = 0; i < 120; i++) e.frame((t += FRAME), false);
    expect(box.plays).toBe(plays);
  });

  it('holds the drift off while a photo is framed or an ornament is picked', () => {
    for (const held of [{ ...view(), photo: true }, { ...view(), selected: 5 }]) {
      const { box, host } = fake(held);
      const e = createEaser(host);
      for (let t = 0; t < 40; t += 0.05) e.frame(t, false);
      expect(box.plays).toBe(0);
      expect(box.v!.turn).toBe(0);
    }
  });

  it('takes a view moved by something else as it stands', () => {
    const { box, host } = fake(view());
    const e = createEaser(host);
    e.frame(0, false);
    e.show({ ...e.view()!, turn: 90 });
    e.frame(FRAME, false);
    expect(box.v!.turn).toBeGreaterThan(0);
    expect(box.v!.turn).toBeLessThan(90);
    box.v = { ...box.v!, turn: 200, tilt: 5, closer: 0.5 };
    const plays = box.plays;
    e.frame(2 * FRAME, false);
    expect(box.v.turn).toBe(200);
    expect(e.view()!.turn).toBe(200);
    for (let t = 3 * FRAME; t < 3; t += FRAME) e.frame(t, false);
    expect(box.plays).toBe(plays);
    expect(box.v.tilt).toBe(5);
  });

  it('does nothing while the scene has no view', () => {
    const { box, host } = fake(null);
    const e = createEaser(host);
    e.touch();
    e.show(view(15));
    e.frame(0, false);
    e.frame(20, false);
    expect(e.view()).toBe(null);
    expect(box.plays).toBe(0);
  });
});
