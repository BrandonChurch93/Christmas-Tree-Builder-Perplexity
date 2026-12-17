import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The plaster and the ceiling seen from near (Decision (858) points 4 and 5; surfaces.plasterNear): a shade in the
// nooks where a wall meets the ceiling, a side wall the back wall and a corner case its wall; a broad faint change
// of tone; and the paint's tooth, which stands at a near view and is gone at the first view. Rules of the text,
// with no new bake, no new mesh, no uniform and no draw call. No picture is drawn here.
describe('the plaster and the ceiling seen from near', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const set = roomSettings.living;
  const words = ['PLASTER_NOOK', 'PLASTER_UNEVEN', 'PLASTER_TOOTH', 'NOOK_BACK', 'NOOK_CASE'];
  const materials = (room: ReturnType<typeof buildLivingRoom>): THREE.ShaderMaterial[] => {
    const seen = new Set<THREE.ShaderMaterial>();
    room.group.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (material && material.defines && 'SHELF_SHADE' in material.defines) seen.add(material);
    });
    return [...seen];
  };

  it('stands on, at the values of the third drawing by the star (Decision (862) point 3)', () => {
    // The tooth as relief has its own word and its own test (tests/room-plaster-relief.test.ts): it is passed through here.
    expect(set.surfaces.plasterNear).toEqual({ on: true, nook: [0.15, 0.2], wallTop: 0, uneven: [0.04, 0.8], tooth: { fine: [0.05, 400], coarse: [0.015, 250] }, relief: set.surfaces.plasterNear.relief });
  });

  it('is five constants on every material of the surface text, and no uniform', () => {
    const room = buildLivingRoom(plan);
    const all = materials(room);
    expect(all.length).toBeGreaterThan(10);
    for (const m of all) {
      expect(m.defines?.PLASTER_NOOK).toBe('vec3(0.1500, 0.2000, 0.0000)');
      expect(m.defines?.PLASTER_UNEVEN).toBe('vec2(0.0400, 0.8000)');
      expect(m.defines?.PLASTER_TOOTH).toBe('vec4(0.0500, 400.0000, 0.0150, 250.0000)');
      // Where the left case ends and the breast ends along the back wall, and the breast's front; then the left
      // case's front and top and the right case's front and top (its crown is not counted: the plan's box).
      expect(m.defines?.NOOK_BACK).toBe('vec3(2.6900, 4.0800, 0.5200)');
      expect(m.defines?.NOOK_CASE).toBe('vec4(0.4000, 2.7000, 0.3800, 2.6000)');
    }
    for (const word of words) expect(text).not.toMatch(new RegExp(`uniform\\s+\\w+\\s+${word}\\b`));
    expect(text).not.toMatch(/uniform\s+\w+\s+uPlaster(Nook|Uneven|Tooth|Near)\b/);
    room.dispose();
  });

  it('is off by its word: every share is 0, and the text then draws nothing of it', () => {
    const word = set.surfaces.plasterNear as { on: boolean };
    const was = word.on;
    try {
      word.on = false;
      const room = buildLivingRoom(plan);
      for (const m of materials(room)) {
        expect(m.defines?.PLASTER_NOOK).toBe('vec3(0.0000, 0.2000, 0.0000)');
        expect(m.defines?.PLASTER_UNEVEN).toBe('vec2(0.0000, 0.8000)');
        expect(m.defines?.PLASTER_TOOTH).toBe('vec4(0.0000, 400.0000, 0.0000, 250.0000)');
      }
      room.dispose();
    } finally {
      word.on = was;
    }
    // Each of the three stands behind its own share.
    expect(text).toContain('if (PLASTER_UNEVEN.x > 0.0) albedo *= 1.0 + PLASTER_UNEVEN.x * (2.0 * fbm(uv * PLASTER_UNEVEN.y + 11.3) - 1.0);');
    expect(text).toContain('if (PLASTER_TOOTH.x + PLASTER_TOOTH.z > 0.0) {');
    expect(text).toContain('if (uBaked > 0.5 && PLASTER_NOOK.x > 0.0 && (uKind == 8 || (uKind == 0 && an.y < 0.5))) {');
    expect(text.split('PLASTER_NOOK.x > 0.0').length - 1).toBe(1);
  });

  it('draws the tooth by the pixel\'s size, so it is gone at the first view and never sparkles', () => {
    // Each grain fades out where a pixel covers a quarter to a half of it (stone.flag.fine, the rule of the
    // mortar's sand), and the whole block is passed where the coarser grain is gone.
    expect(set.stone.flag.fine).toEqual([0.25, 0.5]);
    expect(text).toContain('float fineSeen = 1.0 - smoothstep(uFine.x / PLASTER_TOOTH.y, uFine.y / PLASTER_TOOTH.y, seen);');
    expect(text).toContain('float coarseSeen = 1.0 - smoothstep(uFine.x / PLASTER_TOOTH.w, uFine.y / PLASTER_TOOTH.w, seen);');
    expect(text).toContain('albedo *= 1.0 + PLASTER_TOOTH.x * fineSeen * (2.0 * wrapNoise(fineAt) - 1.0) + PLASTER_TOOTH.z * coarseSeen * (2.0 * wrapNoise(coarseAt) - 1.0);');
    // The grains are counted on a wrapped lattice, so they keep their fineness far from the room's corner.
    expect(text).toContain('float wrapNoise(vec2 p) {');
    // The fade ends where a pixel covers 1.25 mm of the wall for the fine grain and 2 mm for the coarse one.
    const [, gone] = set.stone.flag.fine;
    expect(gone / set.surfaces.plasterNear.tooth.fine[1]).toBeCloseTo(0.00125, 6);
    expect(gone / set.surfaces.plasterNear.tooth.coarse[1]).toBeCloseTo(0.002, 6);
  });

  it('shades the nook as the last thing done to the light, after the room past the open front', () => {
    const far = text.indexOf('    lit = mix(lit, level * wallFall, farShare);');
    const nook = text.indexOf('if (uBaked > 0.5 && PLASTER_NOOK.x > 0.0');
    const out = text.indexOf('  gl_FragColor = vec4((albedo * lit + spec) * shade + glow, 1.0);');
    expect(far).toBeGreaterThan(0);
    expect(nook).toBeGreaterThan(far);
    expect(out).toBeGreaterThan(nook);
    const block = text.slice(nook, out);
    // The ceiling to the side walls and to the fronts of what stands on the back wall, whole.
    expect(block).toContain('float backFront = p.x < NOOK_BACK.x ? NOOK_CASE.x : (p.x < NOOK_BACK.y ? NOOK_BACK.z : NOOK_CASE.z);');
    expect(block).toContain('toMeet = min(min(abs(p.x), abs(uRoom.x - p.x)), p.z - backFront);');
    // A wall's top keeps only its own share of the shade at the ceiling's line, and that share is nothing: the
    // wall is the darker fill there already (Decision (862) point 3a).
    expect(set.surfaces.plasterNear.wallTop).toBeLessThanOrEqual(1 / 3);
    expect(block).toContain('float toMeet = uRoom.y - p.y;');
    expect(block).toContain('float keeps = PLASTER_NOOK.z;');
    expect(block).toContain('float nook = keeps * inNook * inNook;');
    // A side wall keeps the shade whole in its upright nooks: at the back wall and beside the case in its corner.
    expect(block).toContain('float inUpright = 1.0 - smoothstep(0.0, PLASTER_NOOK.y, max(min(p.z, length(max(vec2(p.z - corner.x, p.y - corner.y), 0.0))), 0.0));');
    expect(block).toContain('nook = max(nook, inUpright * inUpright);');
    // Deepest in the nook and gone at its reach, with no step at either end.
    expect(block).toContain('float inNook = 1.0 - smoothstep(0.0, PLASTER_NOOK.y, max(toMeet, 0.0));');
    expect(block).toContain('lit *= 1.0 - PLASTER_NOOK.x * nook;');
    // The older shade of the walls keeps its own line.
    expect(text.split('    lit *= wallFall;').length - 1).toBe(1);
  });
});
