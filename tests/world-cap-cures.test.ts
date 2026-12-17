// THE STANDING CAP (decision (759), point 2, of Dec 16): the cap's three cures, tried behind a word each ((745),
// point 5), are on for every visitor with no word given. THE CAP AS IT WAS is kept by hand: with each cure switched
// off by setCapCure the glass's text, what is handed to it and the shapes are those of 86d3ce86, the join before
// the cures, to the byte (read there by one rule: sha256, its first 16 letters).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ballShape, hookFoot } from '../src/world/ornaments/ballShape';
import { ballFragment, ballVertex, capCureUniforms, capCuresDrawn, crownPool } from '../src/world/ornaments/balls';
import { CAP_CURES, capCureOn, capCures, hookGlintFromAddress, ornamentSettings, ringRoundFromAddress, setCapCure, setHookGlintLook, setRingRoundLook, setCapMetalLook, setNearPitsLook, setSoftCopyLook } from '../src/world/ornaments/ornamentSettings';

const sum = (v: string | Float32Array | Uint16Array | Uint32Array): string =>
  createHash('sha256').update(typeof v === 'string' ? v : Buffer.from(v.buffer, v.byteOffset, v.byteLength)).digest('hex').slice(0, 16);
const shapes = (): string[][] => ([0, 1, 2] as const).map((l) => { const s = ballShape(l); return [sum(s.cap), sum(s.capPlain), sum(s.normal), sum(s.ball)]; });

/** The cap as it was: read on 86d3ce86 before a line of the cures was written. */
const HEAD = {
  fragment: ['f978be8f52ce460f', 65325] as const,
  /** The same with the hook's glint, on without being named since decision (947), point 2: what a visitor gets. */
  glint: ['0b70f41d5f4bc189', 66319] as const,
  vertex: ['b2caac0eb40cc26f', 6400] as const,
  shapes: [
    ['f9900ead03a23c2c', 'f39599b5362ed75d', '729976f7a41daddd', '08b6993ac4b97fdd'],
    ['579039b2d5281094', 'cc1d5b62124b58f6', '28d2438c5fdded5e', '6779fab2581eb030'],
    // The far level is the far ball of decision (771), point 2 (20 round and 10 down), read on the join of the
    // fifty-third cut; on 86d3ce86, with the ball of 12 round, its four were cb33631672daf7d4, 1cbc144391f3fda5,
    // 0d2b346d67bef4d9 and a2d5c9f0c65f4c83.
    ['97d636f6a9958509', '9d39abb6cd7141c8', '391b2584f9627729', '530b70589009ae21']
  ]
};

/** The standing cap's own, kept: the glass's text (the vertex text is the head's) and the three levels' shapes. */
const STANDING = {
  fragment: ['d2e116f95e396561', 66929] as const,
  /** The standing cap's text before the hook's glint (decision (947), point 3): the word -hookglint gives it back. */
  noGlint: ['4778acbb1f3590f8', 65935] as const,
  /** The nearest make before the rounder ring went on (decision (957), point 5): the word -roundring gives it back. */
  noRing: ['21ecea0621c5a55a', 'f39599b5362ed75d', '88b11c00efcb6a93', '08b6993ac4b97fdd'],
  shapes: [
    // The nearest make with the round ring of the thicker wire, on without being named; before it the four of noRing.
    ['804463d87af365b9', 'd239f319126134d1', 'ae5338324994fb47', '5969d5405c5a5350'],
    ['03b5cd0a14295572', 'cc1d5b62124b58f6', '1f2e0356a82ebf94', '6779fab2581eb030'],
    // The far level on the far ball of decision (771), point 2; before it 31879398de9e7c2b, 1cbc144391f3fda5,
    // 66453dc9f65ead77 and a2d5c9f0c65f4c83.
    ['4385e596ee0d6d79', '9d39abb6cd7141c8', '0d48d4fcf685451e', '530b70589009ae21']
  ]
};

/** The hand that shows the cap as it was: every cure switched off. */
const asItWas = (): void => { for (const c of CAP_CURES) setCapCure(c, false); };
/** One cure alone, the other two switched off: what each adds to the cap as it was. */
const alone = (cure: (typeof CAP_CURES)[number]): void => { asItWas(); setCapCure(cure, true); };

// The cap as metal is on without being named since decision (1000), point 4, of Dec 17. This file's numbers are of
// the glass's text without it, so it is taken off here; tests/world-cap-metal.test.ts holds the text with it.
// The near pits are on without being named too (the word nearpits): these heads stand before them.
// So is the fine soft copy (the word softcopy).
beforeEach(() => { setCapMetalLook(false); setNearPitsLook(false); setSoftCopyLook(false); });
afterEach(() => { setCapMetalLook(null); setNearPitsLook(null); setSoftCopyLook(null); });
afterEach(() => { for (const c of CAP_CURES) setCapCure(c, null); setHookGlintLook(null); setRingRoundLook(null); });

describe("the standing cap: its three cures on with no word, and the cap as it was kept by hand", () => {
  it('are on for every visitor, read no address, and a hand switches each off and hands it back', () => {
    for (const c of CAP_CURES) {
      expect(capCureOn(c)).toBe(true);
      setCapCure(c, false);
      expect(capCureOn(c)).toBe(false);
      for (const other of CAP_CURES) if (other !== c) expect(capCureOn(other)).toBe(true);
      setCapCure(c, null);
      expect(capCureOn(c)).toBe(true);
    }
    // No look word names them any more: the settings ask no address for the cap.
    const settings = readFileSync(new URL('../src/world/ornaments/ornamentSettings.ts', import.meta.url), 'utf8');
    expect(settings).not.toContain('capCureFromAddress');
    expect(settings).toContain('return capCureAsked[cure] ?? true;');
  });

  it("draws the standing cap with no hand on it: the raised pool, the crown's dark, the wider ring and the greyer wire", () => {
    expect(capCuresDrawn()).toEqual({ crown: true, loop: true });
    expect(crownPool()).toBe(capCures.firPool);
    expect(crownPool()).toBe(0.6);
    expect(capCureUniforms().uCapCure!.value.toArray()).toEqual([capCures.crownDark, capCures.loop.grey]);
    expect([capCures.crownDark, capCures.loop.grey, capCures.loop.ring, capCures.loop.over]).toEqual([0.35, 0.3, 0.462, 0.322]);
    const text = ballFragment();
    expect(text).toContain('pressed *= 1.0 - uCapCure.x * (1.0 - h0) * tab * fine;');
    expect(text).toContain('metal = mix(metal, vec3(dot(metal, vec3(0.2126, 0.7152, 0.0722))), uCapCure.y);');
    expect(text.split('\n').length - HEAD_LINES()).toBe(6);
    // Kept: the glass's text and the shapes of the standing cap. The vertex text, the plain cup and the glass are
    // the head's; the crown's hardware alone is another.
    expect([sum(text), text.length]).toEqual([...STANDING.fragment]);
    expect([sum(ballVertex()), ballVertex().length]).toEqual([...HEAD.vertex]);
    expect(shapes()).toEqual(STANDING.shapes);
    ([0, 1, 2] as const).forEach((l) => {
      expect(STANDING.shapes[l]![0]).not.toBe(HEAD.shapes[l]![0]);
      // The rounder ring is on the nearest make's two caps, and the ball's numbers follow its corners: old values below.
      const kept = l === 0 ? STANDING.noRing : STANDING.shapes[l]!;
      expect(kept[1]).toBe(HEAD.shapes[l]![1]);
      expect(kept[3]).toBe(HEAD.shapes[l]![3]);
    });
    // The old values, kept as one case: the word -roundring gives the nearest make of before the ring.
    setRingRoundLook(ringRoundFromAddress('?look=all,-roundring'));
    expect(shapes()).toEqual([STANDING.noRing, STANDING.shapes[1], STANDING.shapes[2]]);
    expect(STANDING.noRing[0]).not.toBe(HEAD.shapes[0]![0]);
  });

  it("the cap as it was, by hand: the glass's text, what is handed to it and the shapes are the head's to the byte", () => {
    setRingRoundLook(false); // the head's shapes are of before the rounder ring
    asItWas();
    // The hook's glint is on without being named and is no cure of the cap: the text is the head's with the glint.
    expect([sum(ballFragment()), ballFragment().length]).toEqual([...HEAD.glint]);
    expect([sum(ballVertex()), ballVertex().length]).toEqual([...HEAD.vertex]);
    expect(shapes()).toEqual(HEAD.shapes);
    expect(capCureUniforms()).toEqual({});
    expect(capCuresDrawn()).toEqual({ crown: false, loop: false });
    expect(crownPool()).toBe(ornamentSettings.brass.ownPool);
    expect(crownPool()).toBe(0.2);
    expect(ballFragment()).not.toContain('uCapCure');
    // The glass is handed the crown's share and the cures' own by these and by nothing else.
    const balls = readFileSync(new URL('../src/world/ornaments/balls.ts', import.meta.url), 'utf8');
    expect(balls).toContain('cos((brass.lean * Math.PI) / 180), crownPool()) },\n    ...capCureUniforms(),');
    expect(balls.split('capCureOn(').length - 1).toBe(3);
    expect(balls.split('capCures.').length - 1).toBe(3);
    const shape = readFileSync(new URL('../src/world/ornaments/ballShape.ts', import.meta.url), 'utf8');
    expect(shape.split('capCureOn(').length - 1).toBe(1);
  });

  it("the hook's glint taken off by its word gives the texts of before it byte for byte: the standing cap's and the cap as it was", () => {
    setHookGlintLook(hookGlintFromAddress('?look=all,-hookglint'));
    expect([sum(ballFragment()), ballFragment().length]).toEqual([...STANDING.noGlint]);
    asItWas();
    expect([sum(ballFragment()), ballFragment().length]).toEqual([...HEAD.fragment]);
  });

  it('capfir alone raises the share of the pool: no text, no shape', () => {
    setRingRoundLook(false); // the head's shapes are of before the rounder ring
    alone('capfir');
    expect(crownPool()).toBe(capCures.firPool);
    expect(capCures.firPool).toBeGreaterThan(ornamentSettings.brass.ownPool);
    expect(capCures.firPool).toBeLessThanOrEqual(1);
    expect(sum(ballFragment())).toBe(HEAD.glint[0]);
    expect(shapes()).toEqual(HEAD.shapes);
    expect(capCureUniforms()).toEqual({});
  });

  it("capcrown adds one dark to the crown's field and no shape; the loop's grey is not in it", () => {
    setRingRoundLook(false); // the head's shapes are of before the rounder ring
    alone('capcrown');
    const text = ballFragment();
    expect(text).toContain('pressed *= 1.0 - uCapCure.x * (1.0 - h0) * tab * fine;');
    expect(text).toContain('uniform vec2 uCapCure;');
    expect(text).not.toContain('uCapCure.y');
    expect(text.split('\n').length - HEAD_LINES()).toBe(4);
    const u = capCureUniforms();
    expect(u.uCapCure!.value.toArray()).toEqual([capCures.crownDark, 0]);
    expect(capCures.crownDark).toBeGreaterThan(0);
    expect(capCures.crownDark).toBeLessThan(1);
    expect(shapes()).toEqual(HEAD.shapes);
    expect(crownPool()).toBe(0.2);
  });

  it("caploop widens the crown's ring with its top held, greys its wire, and leaves the plain cup and the glass alone", () => {
    setRingRoundLook(false); // the head's shapes are of before the rounder ring
    asItWas();
    const before = ([0, 1, 2] as const).map((l) => ballShape(l));
    const feet = [hookFoot(0.0335, false), hookFoot(0.0335, true)];
    alone('caploop');
    const L = ornamentSettings.loop;
    expect(capCures.loop.ring).toBeGreaterThan(L.ring);
    expect(capCures.loop.ring + capCures.loop.over).toBeCloseTo(L.ring + L.over, 12);
    // O1's ring to its outer edge: 0.49 of the cap's radius (285 of 583 px and 287 of 580 px).
    expect(capCures.loop.ring + L.wire).toBeCloseTo(0.49, 3);
    expect([hookFoot(0.0335, false), hookFoot(0.0335, true)]).toEqual(feet);
    ([0, 1, 2] as const).forEach((l) => {
      const now = ballShape(l);
      expect(now.triangles).toBe(before[l]!.triangles);
      expect(sum(now.capPlain)).toBe(HEAD.shapes[l]![1]);
      expect(sum(now.ball)).toBe(HEAD.shapes[l]![3]);
      expect(sum(now.cap)).not.toBe(HEAD.shapes[l]![0]);
      // The highest corner of the crown's hardware stands where it stood.
      const top = (a: Float32Array): number => { let m = -Infinity; for (let i = 1; i < a.length; i += 3) m = Math.max(m, a[i]!); return m; };
      expect(top(now.cap)).toBeCloseTo(top(before[l]!.cap), 6);
    });
    const text = ballFragment();
    expect(text).toContain('metal = mix(metal, vec3(dot(metal, vec3(0.2126, 0.7152, 0.0722))), uCapCure.y);');
    expect(text).not.toContain('uCapCure.x');
    expect(text.split('\n').length - HEAD_LINES()).toBe(3);
    expect(capCureUniforms().uCapCure!.value.toArray()).toEqual([0, capCures.loop.grey]);
    expect(crownPool()).toBe(0.2);
  });
});

/** The lines of the glass's text of the cap as it was; the hands are put back as they stood. */
function HEAD_LINES(): number {
  const kept = CAP_CURES.map((c) => capCureOn(c));
  asItWas();
  const n = ballFragment().split('\n').length;
  CAP_CURES.forEach((c, i) => setCapCure(c, kept[i]!));
  return n;
}
