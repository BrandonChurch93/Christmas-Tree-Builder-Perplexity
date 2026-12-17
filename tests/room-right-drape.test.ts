import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';
import { drapesDrawn } from '../src/world/rooms/drapes';
import { broadDrawn, clothDrawn, planDrawn } from '../src/world/rooms/windowDrawn';

// The drape past the window, the right one at the hero lens (Decision (813) point 7), with no new bake and no new
// mesh: its creases as dark bands with flat bottoms between flat faces, the lamps' light on it rising from the glass
// to its far end, and all its other light falling toward the far end, so that end goes dark with the lamps out.
// Constants of the text, no uniform, no draw call more. The drape between the tree and the window is not touched.
describe('the drape past the window', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const set = roomSettings.living;
  const second = set.curtain.cloth.second;
  const materials = (room: ReturnType<typeof buildLivingRoom>): THREE.ShaderMaterial[] => {
    const seen = new Set<THREE.ShaderMaterial>();
    room.group.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (material && material.defines && 'SHELF_SHADE' in material.defines) seen.add(material);
    });
    return [...seen];
  };
  const ends = (): { from: number; to: number } => {
    const near = set.windowNearer;
    const drawn = planDrawn(plan, near);
    const hung = drapesDrawn(drawn, clothDrawn(set.curtain, near), broadDrawn(set.curtain.broad, near));
    const o = drawn.openings.find((k) => k.name === 'window')!;
    return hung.find((d) => d.wall === o.wall && d.to > o.to)!;
  };

  it('stands at the numbers of its three drawings', () => {
    // The first drawing bent the fold's shade by a power under 1 and lost the creases at the hero lens; it was
    // thrown back. The second set the crease as a band and the third moved the tone, the lamps' two shares and
    // the far end's share once more by the straight line. The tone stood at 0.94 before.
    expect(second).toEqual({ crease: [0.15, 0.5], lamps: [0.5, 1.1], far: 0.3 });
    expect(set.curtain.cloth.tone).toEqual([1.07, 0.9]);
  });

  it('keeps its numbers in their senses', () => {
    // The crease: dark whole up to the first share of the way out of the valley, light whole from the second.
    expect(second.crease[0]).toBeGreaterThan(0);
    expect(second.crease[1]).toBeGreaterThan(second.crease[0]);
    expect(second.crease[1]).toBeLessThan(1);
    // The lamps light the far end more than the end over the glass, and the end over the glass takes some.
    expect(second.lamps[0]).toBeGreaterThan(0);
    expect(second.lamps[1]).toBeGreaterThan(second.lamps[0]);
    // The far end keeps a share of its other light and is not put out.
    expect(second.far).toBeGreaterThan(0);
    expect(second.far).toBeLessThan(1);
  });

  it('is two constants on every material of the surface text, at the drawn cloth\'s two ends, and no uniform', () => {
    const room = buildLivingRoom(plan);
    const all = materials(room);
    expect(all.length).toBeGreaterThan(10);
    const d = ends();
    // The end over the glass first: the cloth hangs from inside the window's far side to past it.
    const o = planDrawn(plan, set.windowNearer).openings.find((k) => k.name === 'window')!;
    expect(d.from).toBeLessThan(o.to);
    expect(d.to).toBeGreaterThan(o.to);
    for (const m of all) {
      expect(m.defines?.DRAPE_SECOND).toBe(`vec4(${d.from.toFixed(4)}, ${d.to.toFixed(4)}, 0.1500, 0.5000)`);
      expect(m.defines?.DRAPE_SECOND_LIGHT).toBe('vec3(0.5000, 1.1000, 0.3000)');
    }
    expect(text).not.toMatch(/uniform\s+\w+\s+(DRAPE_SECOND|DRAPE_SECOND_LIGHT|uDrapeSecond\w*)\b/);
    room.dispose();
  });

  it('follows the cloth as it is drawn, with the window\'s word off and with the broader drape\'s word off too', () => {
    const word = set.windowNearer as { on: boolean };
    const broad = set.curtain.broad as { on: boolean };
    const was = [word.on, broad.on];
    const drawnNow = ends();
    try {
      word.on = false;
      let room = buildLivingRoom(plan);
      let d = ends();
      expect(materials(room)[0]!.defines?.DRAPE_SECOND).toBe(`vec4(${d.from.toFixed(4)}, ${d.to.toFixed(4)}, 0.1500, 0.5000)`);
      room.dispose();
      // The plain drape past the window is the narrower cloth: its end over the glass lies elsewhere.
      broad.on = false;
      room = buildLivingRoom(plan);
      d = ends();
      expect(d.from).toBeGreaterThan(drawnNow.from + 0.1);
      expect(materials(room)[0]!.defines?.DRAPE_SECOND).toBe(`vec4(${d.from.toFixed(4)}, ${d.to.toFixed(4)}, 0.1500, 0.5000)`);
      room.dispose();
    } finally {
      word.on = was[0]!;
      broad.on = was[1]!;
    }
  });

  it('touches the drape past the window only, and leaves the first drape\'s lines as they stood', () => {
    expect(text).toContain('float across = first ? 0.0 : smoothstep(DRAPE_SECOND.x, DRAPE_SECOND.y, along);');
    expect(text).toContain('if (!first) cloth = uClothFold.x - (uClothFold.x - uCloth.y) * vTint.b * (1.0 - smoothstep(DRAPE_SECOND.z, DRAPE_SECOND.w, clamp(vTint.r, 0.0, 1.0)));');
    expect(text).toContain('float farKeeps = mix(1.0, DRAPE_SECOND_LIGHT.z, across);');
    expect(text).toContain('lampsTake = mix(DRAPE_SECOND_LIGHT.x, DRAPE_SECOND_LIGHT.y, across) / farKeeps;');
    expect(text).toContain('cloth *= farKeeps;');
    expect(text).toContain('eL *= lampsTake;');
    expect(text).toContain('+ fill * lampsTake * cloth');
    // The first drape: its fold's shade and its rest light by height are the lines they were.
    expect(text).toContain('float cloth = uClothFold.x - (uClothFold.x - uCloth.y) * vTint.b * (1.0 - pow(clamp(vTint.r, 0.0, 1.0), uClothFold.y));');
    expect(text).toContain('+ uClothRest.y * (first ? 1.0 : uClothRound) * fall * uTreeCol * uTreeBounce * gain.y * uTree * cloth;');
    expect(text).toContain('float lampsTake = 1.0;');
    // The first drape's rest light by height is not told anything of this: the fall is still set at two places.
    const from = text.indexOf('if (uBaked > 0.5 && uKind == 12 && uDrapePiece >= 0.0) {');
    const block = text.slice(from, text.indexOf('lit *= first ? uClothTone.x : uClothTone.y;', from));
    expect([...block.matchAll(/\bfall\b = /g)].length).toBe(2);
    // Each constant is read inside the cloth's own branch only: four lines in all.
    expect([...text.matchAll(/^\s+(float|if|lampsTake)\b.*DRAPE_SECOND(_LIGHT)?\./gm)].length).toBe(4);
    expect([...block.matchAll(/^\s+(float|if|lampsTake)\b.*DRAPE_SECOND(_LIGHT)?\./gm)].length).toBe(4);
  });
});
