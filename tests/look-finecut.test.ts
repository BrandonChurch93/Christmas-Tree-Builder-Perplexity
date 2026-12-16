import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildFirShoots, buildFraserTwigs, fineCutDefines, greensFineCut, type FraserTwigs } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';

// A finer cut of a room's greens (decision (707), point 4): the look word `finecut`, a trial, off and outside all.
// The far card's cut is all or nothing at each pixel; with the word it reads the eight pixels about its own and
// keeps a pixel only where one of them at the least is kept on the same card. The fir is not touched.
const F = lookSettings.fraser;
const SEED = F.modelSeed;
const WITH_ALL = ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const;
/** The text the far card is drawn by before the word, as it stood at d374a290 (sha256). */
/** The share of its cut over which a pixel is weak, as the settings keep it. */
const JOIN = lookSettings.fraser.fineCut.join;
const TODAY = 'a2812379c3af076aca623052557482229d495ba149f6384b8db8bfc0d344e4f7';

afterEach(() => {
  lookFromAddress('');
  for (const word of [...WITH_ALL, 'finecut'] as const) setLook(word, false);
  (lookSettings.fraser.fineCut as { least: number }).least = 1;
  (lookSettings.fraser.fineCut as { join: number }).join = JOIN;
});

interface Told {
  defines: Record<string, unknown>;
  text: string;
}

const drawnOf = (built: FraserTwigs): Told[] => {
  built.mesh.updateMatrixWorld(true);
  const found = new Set<THREE.ShaderMaterial>();
  const renderer = {
    info: { autoReset: true },
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(1920, 1080),
    getContextAttributes: () => ({ antialias: false }),
    render: () => undefined,
    renderBufferDirect: (_c: unknown, _s: unknown, _g: unknown, material: THREE.ShaderMaterial) => {
      found.add(material);
    },
  } as unknown as THREE.WebGLRenderer;
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60);
  camera.position.set(0.4, 1.6, 1.1);
  camera.lookAt(0, 1.5, 0);
  camera.updateMatrixWorld(true);
  built.mesh.onBeforeRender(renderer, new THREE.Scene(), camera, built.mesh.geometry, built.mesh.material as THREE.Material, null as never);
  const list = [...found].map((m) => ({ defines: { ...m.defines }, text: m.fragmentShader }));
  built.dispose();
  return list;
};

/** The fir's own materials. */
const fir = (): Told[] => drawnOf(buildFraserTwigs(growTree('fraser', 6, config.seed), SEED));

/** A room's greens of the fir's own shoots, as the living room hands them: no fifth argument and no sixth. */
const greens = (): Told[] => {
  const list = new Float32Array(40 * TWIG_FLOATS);
  for (let i = 0; i < 40; i += 1) list.set([-0.3 + i * 0.012, 1.5, 0, i % 2 === 0 ? 0.6 : -0.6, -0.2, 0.77, F.shootLength], i * TWIG_FLOATS);
  const built = buildFirShoots(list)!;
  built.setAllFar(true);
  return drawnOf(built);
};

/** The text without what stands between `#ifdef CARD_LONE` and its own `#endif`: what a card with no such word is drawn by. */
const withoutTheWord = (text: string): string => {
  const out: string[] = [];
  let deep = 0;
  for (const line of text.split('\n')) {
    if (deep === 0 && line.trim() === '#ifdef CARD_LONE') deep = 1;
    else if (deep > 0 && /^\s*#if/.test(line)) deep += 1;
    else if (deep > 0 && line.trim() === '#endif') deep -= 1;
    else if (deep === 0) out.push(line);
  }
  return out.join('\n');
};

const ofTheWord = (m: Told): string[] => Object.keys(m.defines).filter((k) => k.startsWith('CARD_LONE'));

describe("a finer cut of a room's greens stands behind the word finecut (decision (707), point 4)", () => {
  it('is a trial, off, and outside all', () => {
    expect(LOOK_TRIALS).toContain('finecut');
    expect(LOOK_KEPT).not.toContain('finecut');
    expect(LOOK_WITH_ALL).not.toContain('finecut');
    expect([lookOn('finecut'), greensFineCut()]).toEqual([false, false]);
    lookFromAddress('?look=all');
    expect([lookOn('finecut'), greensFineCut()]).toEqual([false, false]);
    lookFromAddress('?look=all,finecut');
    expect([lookOn('finecut'), greensFineCut()]).toEqual([true, true]);
    expect(F.fineCut).toEqual({ least: 1, join: 0.75 });
  });

  it('off, leaves today\'s frames: no card is told of it, and without its own lines the text is the one of today', () => {
    for (const words of [['fraser'], WITH_ALL] as const) {
      for (const word of words) setLook(word, true);
      const all = [...greens(), ...fir()];
      expect(all.some((m) => 'CARD' in m.defines)).toBe(true);
      for (const m of all) {
        expect(ofTheWord(m)).toEqual([]);
        // What the word adds stands between #ifdef CARD_LONE and #endif, and nowhere else.
        expect(createHash('sha256').update(withoutTheWord(m.text)).digest('hex')).toBe(TODAY);
        expect(m.text).not.toBe(withoutTheWord(m.text));
      }
      expect(fineCutDefines()).toEqual({});
    }
  });

  it('on, tells the greens\' far cards the count and the upright card\'s edges, and moves nothing else of a green', () => {
    for (const word of WITH_ALL) setLook(word, true);
    const before = greens();
    const firBefore = fir();
    setLook('finecut', true);
    const after = greens();
    const cards = after.filter((m) => 'CARD' in m.defines);
    expect(cards.length).toBeGreaterThan(0);
    for (const m of cards) {
      expect(m.defines).toHaveProperty('CARD_LONE', '1.0');
      expect(m.defines).toHaveProperty('CARD_LONE_JOIN', JOIN.toFixed(3));
      expect(m.defines).toHaveProperty('CARD_LONE_UPRIGHT', `${(-F.card.under).toFixed(4)}, ${F.card.over.toFixed(4)}`);
    }
    for (const m of after.filter((m) => !('CARD' in m.defines))) expect(ofTheWord(m)).toEqual([]);
    const bare = (m: Told): Record<string, unknown> => Object.fromEntries(Object.entries(m.defines).filter(([k]) => !k.startsWith('CARD_LONE')));
    expect(after.map(bare)).toEqual(before.map(bare));
    // The fir is not touched by the word.
    expect(fir()).toEqual(firBefore);
    for (const m of firBefore) expect(ofTheWord(m)).toEqual([]);
    // A count of none is the word off.
    (lookSettings.fraser.fineCut as { least: number }).least = 0;
    expect(fineCutDefines()).toEqual({});
    expect(fineCutDefines(true)).toEqual({});
  });

  it('reads the eight pixels about a pixel by the cut of the pixel itself', () => {
    setLook('fraser', true);
    const text = greens()[0]!.text;
    expect(text.match(/cardKeptAt\(/g)!.length).toBe(9);
    for (const at of ['-1, -1', '0, -1', '1, -1', '-1, 0', '1, 0', '-1, 1', '0, 1', '1, 1']) expect(text).toContain(`q + ivec2(${at}), upright, turn, thin, base, far);`);
    // A kept pixel stays where CARD_LONE of the eight are kept or weak; a weak one stays beside a kept one; the
    // plain cut below then lets the pixel by.
    expect(text).toContain('if (cover > cutOwn ? keptAbout.y < float(CARD_LONE) : (cover <= float(CARD_LONE_JOIN) * cutOwn || keptAbout.x < 1.0)) discard;\n      cover = 1.0;\n#endif');
    expect(text).toContain('return on ? vec2(cover > least ? 1.0 : 0.0, cover > float(CARD_LONE_JOIN) * least ? 1.0 : 0.0) : vec2(0.0);');
    // The pixel's own cut is the one of today's line, with the comb and without.
    expect(text).toContain('float cutOwn = fract(pattern + uSample);');
    expect(text).toContain('cutOwn = mix(float(CARD_COMB), cutOwn, far);');
    // A share of 1 leaves no pixel weak (drawing 1); the share is held between 0 and 1.
    setLook('finecut', true);
    (lookSettings.fraser.fineCut as { join: number }).join = 1;
    expect(fineCutDefines().CARD_LONE_JOIN).toBe('1.000');
    (lookSettings.fraser.fineCut as { join: number }).join = 1.7;
    expect(fineCutDefines().CARD_LONE_JOIN).toBe('1.000');
    // Its one read of the card's picture more stands behind the word: without its lines the program reads twice, as today.
    expect(text.match(/texture2D\(/g)).toHaveLength(3);
    expect(withoutTheWord(text).match(/texture2D\(/g)).toHaveLength(2);
    // The same pattern of sixteen steps and the same share of the cover as the pixel's own cut.
    expect(text.match(/int stepOf = 4 \* \(\(\(lo\.x \^ lo\.y\) << 1\) \| lo\.y\) \+ \(\(\(hi\.x \^ hi\.y\) << 1\) \| hi\.y\);/g)!.length).toBe(2);
    expect(text).toContain('least = mix(float(CARD_COMB), least, far);');
  });
});
