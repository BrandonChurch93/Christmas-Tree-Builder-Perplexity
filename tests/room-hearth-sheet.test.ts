import { readFileSync, statSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The hearth stone's sheet (Decision (983) point 3; stone.flagSheet), on by its word at High (Decision (993)
// point 3): a measured
// cleft rock face in one file, its normal and its tone, laid on the hearth stone's flags, its front's stones and
// its mortar in place of the rule's own tone, cleft marks and bump. At High only. One file, one texture; no draw
// call and no triangle. No picture is drawn here: the drawings and their readings are told in the commit.
describe('the hearth stone\'s sheet', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const word = roomSettings.living.stone.flagSheet as { on: boolean };
  // The word as this head holds it: on by default at High (Decision (993) point 3); off by its word gives the
  // head before it.
  const WORD_ON_BY_DEFAULT = true;
  const FILE = './assets/rooms/living-flag-form-1024.webp';
  const stonesOf = (room: ReturnType<typeof buildLivingRoom>): THREE.ShaderMaterial => {
    let found: THREE.ShaderMaterial | undefined;
    room.group.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (material && material.name === 'room fieldstone') found = material;
    });
    if (!found) throw new Error('the room has no fieldstone material');
    return found;
  };
  // A page whose loader answers every file in the next turn and keeps the list of what was asked for.
  const page = (): { asked: string[] } => {
    const asked: string[] = [];
    vi.stubGlobal('document', {});
    vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation((url, onLoad) => {
      asked.push(url);
      const sheet = new THREE.Texture() as THREE.Texture<HTMLImageElement>;
      queueMicrotask(() => onLoad?.(sheet));
      return sheet;
    });
    return { asked };
  };
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('keeps its settings: its word, the file\'s size, the two sizes it is laid at and its four shares', () => {
    // The top under the sheet has a word and values of its own (tests/room-flag-top-sheet.test.ts); the sheet's own
    // stand here as they were ruled.
    const { top, ...sheet } = roomSettings.living.stone.flagSheet;
    expect(sheet).toEqual({ on: WORD_ON_BY_DEFAULT, files: 1024, across: 2, near: 0.25, tone: 1, nearTone: 1, relief: 1, nearRelief: 1 });
    expect(Object.keys(top).sort()).toEqual(['marks', 'on', 'tone']);
  });

  it('is one file of at most 400,000 bytes', () => {
    const bytes = statSync(new URL('../public/assets/rooms/living-flag-form-1024.webp', import.meta.url)).size;
    expect(bytes).toBeGreaterThan(100000);
    expect(bytes).toBeLessThanOrEqual(400000);
  });

  it('stands in the text guarded three times: its two uniforms, its reads and its normal; the rule\'s marks stand aside for it', () => {
    expect(text.split('#if FLAG_SHEET_ON\n').length - 1).toBe(3);
    const from = text.indexOf('#if FLAG_SHEET_ON\n');
    const first = text.slice(from, text.indexOf('#endif\n', from));
    expect(first).toContain('uniform sampler2D uFlagForm;');
    expect(first).toContain('uniform float uFlagOn;');
    // Outside the guard the sheet's two uniforms are not named at all: with the word off the text reads no file.
    const bare = text.replace(/#if FLAG_SHEET_ON\n[\s\S]*?#endif\n/g, '');
    expect(bare).not.toMatch(/texture(Grad|2D)?\(uFlagForm/);
    expect(bare).not.toMatch(/uFlagOn [<>]/);
    const reads = text.slice(text.indexOf('#if FLAG_SHEET_ON\n', from + 1));
    const guarded = reads.slice(0, reads.indexOf('#endif\n'));
    // The hearth stone alone: no wall stone of the breast (those carry a move past 1) and nothing over the flags.
    expect(guarded).toContain('bySheet = uFlagOn > 0.5 && vUv.x <= 1.0 && p.y < uBreast.w + uFlags.z + 0.01 && p.z > uBreast.z - 0.02;');
    // A flag alone has a shift of its own; the front, whose stones shade toward their feet, is laid by its place.
    expect(guarded).toContain('vec3 shift = flag ? vec3(h21(vec2(ownAt, 5.7)), h21(vec2(ownAt, 8.3)), h21(vec2(ownAt, 2.9))) : vec3(0.0);');
    // Six reads, each by the steps of the place itself and not of a stone's own shift.
    expect(guarded.split('textureGrad(uFlagForm, ').length - 1).toBe(6);
    expect(guarded).not.toContain('texture2D(');
    // By the stone's own place: no time and no place on the screen in it.
    expect(guarded).not.toMatch(/uTime|gl_FragCoord/);
    expect(text).toContain('if (flag && n.y > 0.5 && !bySheet) {');
    expect(text).toContain('if (bySheet) { n = normalize(n + sheetTurn); bump = 0.0; }');
  });

  it('with its word off no level asks for the file or makes the stones\' program again, and the word stands at 0', async () => {
    const was = word.on;
    word.on = false;
    const { asked } = page();
    try {
      const room = buildLivingRoom(plan);
      const stones = stonesOf(room);
      expect(stones.defines?.FLAG_SHEET_ON).toBe('0');
      room.setQuality('high');
      await room.ready();
      for (const level of ['high', 'low', 'medium', 'low', 'high'] as const) {
        const before = stones.version;
        room.setQuality(level);
        await room.ready();
        expect(stones.defines?.FLAG_SHEET_ON, level).toBe('0');
        expect(stones.version, level).toBe(before);
      }
      expect(asked.filter((url) => url.includes('living-flag-'))).toEqual([]);
      expect((stones.uniforms.uFlagOn as { value: number }).value).toBe(0);
      room.dispose();
    } finally {
      word.on = was;
    }
  });

  it('on by its word the file is asked for once, at High, and the stones\' program is made again only on entering or leaving High', async () => {
    const steps: ['high' | 'medium' | 'low', string][] = [['high', '1'], ['medium', '0'], ['low', '0'], ['high', '1'], ['low', '0'], ['medium', '0']];
    const was = word.on;
    word.on = true;
    const { asked } = page();
    try {
      // Told Medium before anything is asked for: the file is never asked for.
      const lesser = buildLivingRoom(plan);
      lesser.setQuality('medium');
      await lesser.ready();
      lesser.setQuality('low');
      await lesser.ready();
      expect(asked.filter((url) => url.includes('living-flag-'))).toEqual([]);
      expect(stonesOf(lesser).defines?.FLAG_SHEET_ON).toBe('0');
      lesser.dispose();
      asked.length = 0;
      const room = buildLivingRoom(plan);
      const stones = stonesOf(room);
      expect(stones.defines?.FLAG_SHEET_ON).toBe('1');
      expect(stones.defines?.FLAG_SHEET).toBe('vec2(2.0000, 0.2500)');
      expect(stones.defines?.FLAG_LOOK).toBe('vec4(1.0000, 1.0000, 1.0000, 1.0000)');
      for (const [level, value] of steps) {
        const before = stones.version;
        const stood = stones.defines?.FLAG_SHEET_ON;
        room.setQuality(level);
        await room.ready();
        expect(stones.defines?.FLAG_SHEET_ON, level).toBe(value);
        expect(stones.version - before, level).toBe(stood === value ? 0 : 1);
      }
      expect(asked.filter((url) => url.includes('living-flag-'))).toEqual([FILE]);
      expect((stones.uniforms.uFlagOn as { value: number }).value).toBe(1);
      room.dispose();
    } finally {
      word.on = was;
    }
  });

  it('adds no draw call and no triangle, and the same uniforms stand on the stones on as off', () => {
    const read = (on: boolean): { calls: number; triangles: number; uniforms: string[] } => {
      const was = word.on;
      word.on = on;
      try {
        const room = buildLivingRoom(plan);
        const got = { calls: room.drawCalls, triangles: room.triangles, uniforms: Object.keys(stonesOf(room).uniforms).sort() };
        room.dispose();
        return got;
      } finally {
        word.on = was;
      }
    };
    expect(read(true)).toEqual(read(false));
  });
});
