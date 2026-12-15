import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The mantel's beam (roomSettings.living.mantel): a hewn timber, a stand-in. Its grain is the boards' material;
// its checks, its knots and its facets are drawn by rule in the room's text, from constants the settings own.
describe('the mantel\'s beam, a hewn timber', () => {
  const set = roomSettings.living.mantel;
  const plan = roomPlan('living');
  const mantel = plan.boxes.find((b) => b.name === 'mantel')!;
  const text = readFileSync(join(__dirname, '..', 'src', 'world', 'rooms', 'living.ts'), 'utf8');
  const fixed = (v: number) => v.toFixed(4);

  it('is a red brown wood: more red than green, more green than blue, and deeper than the room\'s boards are pale', () => {
    const [r, g, b] = set.colour;
    expect(r).toBeGreaterThan(g * 1.8);
    expect(g).toBeGreaterThan(b * 2);
    expect(r).toBeLessThanOrEqual(0.3);
    // The plank's own picture shows, but weaker than on the boards: its broad figure reads as a sawn board
    // (Decision (543) point 7 d). The fine lines along the beam are drawn by rule.
    expect(set.grain).toBeGreaterThan(0);
    expect(set.grain).toBeLessThan(1);
    const lines = set.hewn.lines;
    // Close together: 8 to 30 lines up the face. Long: a line changes along the beam at most a twentieth as
    // fast as across it. Dark, and not black; some of the wood dark and more of it not.
    expect(lines.per * mantel.size[1]).toBeGreaterThanOrEqual(8);
    expect(lines.per * mantel.size[1]).toBeLessThanOrEqual(30);
    expect(lines.per / lines.along).toBeGreaterThanOrEqual(20);
    expect(lines.dark).toBeGreaterThan(0.2);
    expect(lines.dark).toBeLessThanOrEqual(0.6);
    expect(lines.from).toBeGreaterThanOrEqual(0.4);
    expect(lines.from).toBeLessThanOrEqual(0.7);
  });

  it('keeps each knot inside the front face, clear of its edges, and a check thinner than a knot', () => {
    expect(set.hewn.knots.length).toBe(2);
    for (const [along, up, wide] of set.hewn.knots) {
      // The ring round a knot reaches 2.8 hearts out across the face and 2.8 / 0.55 along it.
      expect(wide).toBeGreaterThan(0.003);
      expect((up - 0) * mantel.size[1], 'foot').toBeGreaterThan(2.8 * wide);
      expect((1 - up) * mantel.size[1], 'top').toBeGreaterThan(2.8 * wide);
      expect(along * mantel.size[0], 'left end').toBeGreaterThan((2.8 / 0.55) * wide);
      expect((1 - along) * mantel.size[0], 'right end').toBeGreaterThan((2.8 / 0.55) * wide);
      expect(set.hewn.checks.wide).toBeLessThan(wide);
    }
    // No two knots at one place.
    expect(Math.abs(set.hewn.knots[0]![0] - set.hewn.knots[1]![0]) * mantel.size[0]).toBeGreaterThan(0.2);
    const look = set.hewn.knotLook;
    expect(look.heart).toBeGreaterThan(look.ring);
    expect(look.heart).toBeLessThan(1);
    expect(look.ring).toBeGreaterThan(0);
  });

  it('draws checks that are cracks and not stripes: thin, broken, and not in every cell', () => {
    const c = set.hewn.checks;
    // Thin beside the face: a check's whole breadth is under a twentieth of the face's height.
    expect(2 * c.wide).toBeLessThan(mantel.size[1] / 20);
    expect(c.wide).toBeGreaterThan(0);
    // A cell is shorter than the beam, so more than one check lies along it, and longer than the face is high.
    expect(c.every).toBeLessThan(mantel.size[0] / 2);
    expect(c.every).toBeGreaterThan(mantel.size[1]);
    expect(c.share).toBeGreaterThan(0);
    expect(c.share).toBeLessThan(1);
    expect(c.tone).toBeGreaterThan(0);
    expect(c.tone).toBeLessThan(1);
    // The facets change the tone a little and are longer than a check is wide.
    expect(set.hewn.facets.tone).toBeGreaterThan(0);
    expect(set.hewn.facets.tone).toBeLessThanOrEqual(0.15);
    expect(set.hewn.facets.long).toBeGreaterThan(0.03);
  });

  it('hands the text the settings\' numbers as constants and no uniform', () => {
    const room = buildLivingRoom(plan);
    const knot = ([along, up, wide]: number[]) =>
      `vec3(${fixed(mantel.at[0] + (along! - 0.5) * mantel.size[0])}, ${fixed((up! - 0.5) * mantel.size[1])}, ${fixed(wide!)})`;
    const c = set.hewn.checks, look = set.hewn.knotLook, f = set.hewn.facets;
    let beams = 0;
    room.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m && !Array.isArray(m) && m.name === 'room beam') {
        beams++;
        expect(m.defines!.BEAM_CHECKS).toBe(`vec4(${fixed(c.every)}, ${fixed(c.wide)}, ${fixed(c.tone)}, ${fixed(c.share)})`);
        expect(m.defines!.BEAM_KNOT_A).toBe(knot(set.hewn.knots[0]!));
        expect(m.defines!.BEAM_KNOT_B).toBe(knot(set.hewn.knots[1]!));
        expect(m.defines!.BEAM_KNOT_LOOK).toBe(`vec3(${fixed(look.heart)}, ${fixed(look.ring)}, ${fixed(look.part)})`);
        expect(m.defines!.BEAM_FACETS).toBe(`vec2(${fixed(f.long)}, ${fixed(f.tone)})`);
        expect(m.defines!.BEAM_LINES).toBe(`vec4(${fixed(set.hewn.lines.per)}, ${fixed(set.hewn.lines.along)}, ${fixed(set.hewn.lines.dark)}, ${fixed(set.hewn.lines.from)})`);
        expect((m.uniforms.uBeamGrain!.value as number)).toBe(set.grain);
        expect((m.uniforms.uBase!.value as THREE.Vector3).toArray()).toEqual([...set.colour]);
      }
    });
    expect(beams).toBeGreaterThan(0);
    expect(text).not.toMatch(/uniform [a-z0-9]+ BEAM_/);
    // The marks are the beam's alone: they stand in its own branch of the text and on its front and top only.
    expect(text).toContain('albedo *= 1.0 - BEAM_CHECKS.z * check;');
    expect(text).toContain('albedo *= 1.0 - BEAM_LINES.z * (mix(0.25, smoothstep(BEAM_LINES.w, BEAM_LINES.w + 0.2, lineNoise), lineSeen) - 0.25);');
    expect(text).toContain('if (an.y <= 0.6 && an.x <= 0.6) {');
    room.dispose();
  });
  it('reads the far lights from its own middle by one number, and the near lights place by place (Decision (537) point 4)', () => {
    // 0 is place by place, as the room stood; 1 is all from the middle. No more and no less.
    expect(set.even).toBeGreaterThanOrEqual(0);
    expect(set.even).toBeLessThanOrEqual(1);
    const room = buildLivingRoom(plan);
    let beams = 0;
    room.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m && !Array.isArray(m) && m.name === 'room beam') {
        beams++;
        // The middle is the plan's own: where the mantel's box stands along the room.
        expect(m.defines!.BEAM_EVEN).toBe(`vec2(${fixed(set.even)}, ${fixed(mantel.at[0])})`);
      }
    });
    expect(beams).toBeGreaterThan(0);
    expect(text).not.toMatch(/uniform [a-z0-9]+ BEAM_EVEN/);
    // The beam's alone: every other kind reads each light from its own place and with its own line to the eye.
    expect(text).toContain('vec3 pFar = p, vFar = v;');
    expect(text).toContain('if (uKind == 20) { pFar.x = mix(p.x, BEAM_EVEN.y, BEAM_EVEN.x); vFar = normalize(uTurnBack * cameraPosition + uOff - pFar); }');
    // The far lights: the lamps' two points, the window's one, the tree's one, each with its gleam.
    expect(text).toContain('shine(uLampAt[0], uLampCol[0], 0.3, pFar, n, vFar, gloss, power, a, s);');
    expect(text).toContain('shine(uLampAt[1], uLampCol[1], 0.3, pFar, n, vFar, gloss, power, a, s);');
    expect(text).toContain('if (ruled) shine(uWinAt, uWinCol, 0.2, pFar, n, vFar, gloss, power, a, s);');
    expect(text).toContain('float inward = smoothstep(0.0, 0.5, dot(normalize(pFar - uWinAt), uWinIn));');
    expect(text).toContain('if (ruled) shine(uTreeAt, uTreeCol, 0.5, pFar, n, vFar, gloss, power, a, s);');
    // And no other: the fire and the candles are near lights and stay place by place. The two names stand
    // where they are made and on the lines of those four lights, nowhere else.
    expect([...text.matchAll(/\bpFar\b/g)].length).toBe(8);
    expect([...text.matchAll(/\bvFar\b/g)].length).toBe(6);
    room.dispose();
  });
});
