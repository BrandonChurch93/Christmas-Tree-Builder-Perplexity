// Ruling (1590), point 4, on (1589), point 3.b. The dotted line from the mouse to the ring was drawn only when the
// ring's middle stood more than two ball widths from the mouse (decision (1483), 3). That bound was made at the
// whole tree, where a ball is some 20 px wide. At the nearest view a Large ball is over 230 px wide: on the 73rd
// the rooms builder's mouse stood 137 and 147 px from the ring's middle, 19 and 29 px outside its rim, and
// nothing tied the two. Now the line is drawn whenever the mouse stands outside the rim by more than a small
// clear, at every view. Rules only; the look is the rooms builder's and the lead's to see in a browser.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LAND_FAR_BALLS, LAND_LINE_CLEAR_REM, LAND_LINE_GAP, landLook } from '../src/ui/land';

const rem = 16;
const clear = LAND_LINE_CLEAR_REM * rem;
/** The ring's rim, from its middle: the ball's radius and a hair (land.ts, landLook). */
const rim = (r: number): number => Math.max(r, 0.3 * rem) + 1.5;
/** A mouse `d` px to the right of the place's middle. */
const at = (r: number, d: number) => landLook({ x: 700, y: 400, r }, { x: 700 + d, y: 400 }, rem);

describe('the clear', () => {
  it('is small: under a rem, and more than the gap the line leaves at the pointer', () => {
    expect(clear).toBeLessThan(rem);
    expect(clear).toBeGreaterThan(LAND_LINE_GAP);
  });
});

describe('near the tree: the rooms builder\'s two readings on the 73rd', () => {
  // The ring's rim stood 118 px from its middle: a ball drawn 116.5 px in radius.
  const r = 116.5;
  it('the mouse 137 px from the ring\'s middle, 19 px outside its rim: a line now', () => {
    expect(rim(r)).toBeCloseTo(118, 5);
    const look = at(r, 137);
    expect(look.far).toBe(false);
    expect(look.line).not.toBeNull();
  });
  it('the mouse 147 px from the middle, 29 px outside the rim: a line now', () => {
    expect(at(r, 147).line).not.toBeNull();
  });
  it('the mouse 112 px from the middle is inside the ring: no line, the ring is round it', () => {
    expect(at(r, 112).line).toBeNull();
  });
  it('the line runs from just off the mouse to the rim, and no farther', () => {
    const line = at(r, 147).line!;
    expect(line.x).toBeCloseTo(700 + 147 - LAND_LINE_GAP, 5);
    expect(line.y).toBeCloseTo(400, 5);
    expect(line.length).toBeCloseTo(147 - 118 - LAND_LINE_GAP, 5);
    // It points from the mouse at the ring's middle.
    expect(Math.abs(line.turn)).toBeCloseTo(Math.PI, 8);
  });
});

describe('when the line is drawn, at every size of the ring', () => {
  // Radii the scene draws a ball at: the smallest the ring allows, the three sizes at the whole tree, after a
  // notch, half way and at the nearest view.
  const radii = [1, 4.8, 7.7, 10.5, 13.8, 20, 46, 92, 116.5, 150];
  it('not while the mouse is inside the ring or on its rim', () => {
    for (const r of radii) for (const d of [0, rim(r) / 2, rim(r)]) expect(at(r, d).line, `radius ${r}, ${d} px`).toBeNull();
  });
  it('not within the clear outside the rim: the ring is at the mouse already', () => {
    for (const r of radii) {
      expect(at(r, rim(r) + clear - 0.01).line, `radius ${r}`).toBeNull();
      expect(at(r, rim(r) + clear / 2).line, `radius ${r}`).toBeNull();
    }
  });
  it('from just beyond the clear on, however far', () => {
    for (const r of radii) for (const more of [0.01, 1, 10, 100, 1000]) expect(at(r, rim(r) + clear + more).line, `radius ${r}, ${more} px beyond`).not.toBeNull();
  });
  it('the same in every direction from the ring', () => {
    for (const r of [10.5, 116.5]) for (let k = 0; k < 16; k += 1) {
      const a = (k * Math.PI) / 8;
      const d = rim(r) + clear + 5;
      const look = landLook({ x: 700, y: 400, r }, { x: 700 + d * Math.cos(a), y: 400 + d * Math.sin(a) }, rem);
      expect(look.line, `radius ${r}, direction ${k}`).not.toBeNull();
      // The far end lies on the rim.
      const line = look.line!;
      const ex = line.x + Math.cos(line.turn) * line.length;
      const ey = line.y + Math.sin(line.turn) * line.length;
      expect(Math.hypot(ex - 700, ey - 400)).toBeCloseTo(rim(r), 5);
    }
  });
  it('is never a stub: the shortest line drawn is the clear less the gap', () => {
    for (const r of radii) {
      const line = at(r, rim(r) + clear + 0.01).line!;
      expect(line.length).toBeGreaterThan(clear - LAND_LINE_GAP);
      expect(line.length).toBeGreaterThanOrEqual(7);
    }
  });
  it('takes no line away: every place that was far (two ball widths) still has its line', () => {
    for (const r of radii) {
      const bound = LAND_FAR_BALLS * 2 * Math.max(r, 0.3 * rem);
      // Two ball widths lie outside the rim by more than the clear.
      expect(bound, `radius ${r}`).toBeGreaterThan(rim(r) + clear);
      for (const more of [0.01, 5, 300]) {
        const look = at(r, bound + more);
        expect(look.far).toBe(true);
        expect(look.line, `radius ${r}`).not.toBeNull();
      }
    }
    // And at other sizes of the rem.
    for (const px of [12, 14, 16, 20, 24]) for (const r of radii) expect(LAND_FAR_BALLS * 2 * Math.max(r, 0.3 * px), `rem ${px}, radius ${r}`).toBeGreaterThan(Math.max(r, 0.3 * px) + 1.5 + LAND_LINE_CLEAR_REM * px);
  });
  it('the word "far" is as it was: beyond two ball widths, whatever the line does', () => {
    expect(at(10.5, 42).far).toBe(false);
    expect(at(10.5, 43).far).toBe(true);
    expect(at(116.5, 147).far).toBe(false);
    expect(at(116.5, 467).far).toBe(true);
  });
});

describe('what it changes at the whole tree, said plainly', () => {
  // The three sizes as drawn at 1440 by 900 at the whole tree (radius in px): Small, Medium, Large.
  const sizes: [string, number, number, number][] = [
    ['Small', 7.7, 21.2, 30.8],
    ['Medium', 10.5, 24, 42],
    ['Large', 13.8, 27.3, 55.2],
  ];
  it('the line comes sooner there too: from the rim and the clear, where it waited for two ball widths', () => {
    for (const [name, r, now, was] of sizes) {
      expect(rim(r) + clear, name).toBeCloseTo(now, 5);
      expect(LAND_FAR_BALLS * 2 * r, name).toBeCloseTo(was, 5);
      expect(at(r, now - 0.5).line, name).toBeNull();
      expect(at(r, now + 0.5).line, name).not.toBeNull();
    }
  });
});

describe('the page', () => {
  const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
  const a = mount.indexOf('function drawLand(');
  const draw = mount.slice(a, mount.indexOf('\n  }\n', a));
  it('draws the line landLook gives and hides it where it gives none: no rule of its own', () => {
    expect(draw).toContain('const look = landLook(p, landPointer, layout.remPx);');
    expect(draw).toContain('land.line.hidden = !look.line;');
    expect(draw.match(/landLook\(/g)).toHaveLength(1);
  });
  it('still marks a far ring for the walks', () => {
    expect(draw).toContain("land.ring.toggleAttribute('data-far', look.far);");
  });
  it('has no ring and no line in the film: the ring is not asked for there', () => {
    expect(draw).toContain('film: !!host.film');
  });
});
