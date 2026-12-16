// The cap's three cures (decision (745), point 5, and (748), point 1, of Dec 16): each behind a word of its own
// that is OFF; with the words off the glass's text, what is handed to it and the shapes are the head's to the
// byte (86d3ce86, the join before the cures, read there by one rule: sha256, its first 16 letters).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { ballShape, hookFoot } from '../src/world/ornaments/ballShape';
import { ballFragment, ballVertex, capCureUniforms, capCuresDrawn, crownPool } from '../src/world/ornaments/balls';
import { CAP_CURES, capCureFromAddress, capCureOn, capCures, ornamentSettings, setCapCure } from '../src/world/ornaments/ornamentSettings';

const sum = (v: string | Float32Array | Uint16Array | Uint32Array): string =>
  createHash('sha256').update(typeof v === 'string' ? v : Buffer.from(v.buffer, v.byteOffset, v.byteLength)).digest('hex').slice(0, 16);
const shapes = (): string[][] => ([0, 1, 2] as const).map((l) => { const s = ballShape(l); return [sum(s.cap), sum(s.capPlain), sum(s.normal), sum(s.ball)]; });

/** The head's own, read on 86d3ce86 before a line of the cures was written. */
const HEAD = {
  fragment: ['f978be8f52ce460f', 65325] as const,
  vertex: ['b2caac0eb40cc26f', 6400] as const,
  shapes: [
    ['f9900ead03a23c2c', 'f39599b5362ed75d', '729976f7a41daddd', '08b6993ac4b97fdd'],
    ['579039b2d5281094', 'cc1d5b62124b58f6', '28d2438c5fdded5e', '6779fab2581eb030'],
    ['cb33631672daf7d4', '1cbc144391f3fda5', '0d2b346d67bef4d9', 'a2d5c9f0c65f4c83']
  ]
};

afterEach(() => { for (const c of CAP_CURES) setCapCure(c, null); });

describe("the cap's three cures, each behind its word", () => {
  it('are off unless the look word names them, and all does not name them', () => {
    for (const c of CAP_CURES) {
      expect(capCureOn(c)).toBe(false);
      expect(capCureFromAddress(c, '')).toBe(false);
      expect(capCureFromAddress(c, '?look=all')).toBe(false);
      expect(capCureFromAddress(c, '?look=ornaments,gleam')).toBe(false);
      expect(capCureFromAddress(c, `?look=ornaments,${c}`)).toBe(true);
      for (const other of CAP_CURES) if (other !== c) expect(capCureFromAddress(other, `?look=${c}`)).toBe(false);
    }
  });

  it("with the words off the glass's text, what is handed to it and the shapes are the head's to the byte", () => {
    expect([sum(ballFragment()), ballFragment().length]).toEqual([...HEAD.fragment]);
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

  it('capfir raises the share of the pool alone: no text, no shape', () => {
    setCapCure('capfir', true);
    expect(crownPool()).toBe(capCures.firPool);
    expect(capCures.firPool).toBeGreaterThan(ornamentSettings.brass.ownPool);
    expect(capCures.firPool).toBeLessThanOrEqual(1);
    expect(sum(ballFragment())).toBe(HEAD.fragment[0]);
    expect(shapes()).toEqual(HEAD.shapes);
    expect(capCureUniforms()).toEqual({});
  });

  it("capcrown adds one dark to the crown's field and no shape; the loop's grey is not in it", () => {
    setCapCure('capcrown', true);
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
    const before = ([0, 1, 2] as const).map((l) => ballShape(l));
    const feet = [hookFoot(0.0335, false), hookFoot(0.0335, true)];
    setCapCure('caploop', true);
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

/** The lines of the glass's text with the words off. */
function HEAD_LINES(): number {
  const kept = CAP_CURES.map((c) => capCureOn(c));
  for (const c of CAP_CURES) setCapCure(c, false);
  const n = ballFragment().split('\n').length;
  CAP_CURES.forEach((c, i) => setCapCure(c, kept[i]! ? true : null));
  return n;
}
