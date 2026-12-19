import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildFirShoots, buildFraserTwigs, fineCutDefines, greensFineCut, type FraserTwigs } from '../src/world/tree/fraser';
import { growTree, TWIG_FLOATS } from '../src/world/tree/grow';

// A finer cut of a room's greens (decision (707), point 4): the look word `finecut`, a trial, off by itself and on
// under the word all (decision (723), point 2); ?look=all,-finecut leaves it out.
// The far card's cut is all or nothing at each pixel; with the word it reads the eight pixels about its own and
// keeps a pixel only where one of them at the least is kept on the same card. The fir is not touched.
const F = lookSettings.fraser;
const SEED = F.modelSeed;
/** The words of all but the word itself: the page as it stood before decision (723). */
const WITH_ALL = ['fraser', 'room', 'lights', ...LOOK_WITH_ALL.filter((word) => word !== 'finecut')] as const;
/** The text the far card is drawn by before the word, as it stood at d374a290 (sha256). */
const TODAY = 'a2812379c3af076aca623052557482229d495ba149f6384b8db8bfc0d344e4f7';

afterEach(() => {
  lookFromAddress('');
  for (const word of [...WITH_ALL, 'finecut'] as const) setLook(word, false);
  (lookSettings.fraser.fineCut as { least: number }).least = 1;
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

/**
 * The text without the lines of the trial word needlesease (decision (758), point 4): what stands between
 * `#ifdef NEAR_EASE` and its `#else` (or its `#endif`, where it has no other side) goes, the other side stays. No make
 * here is given NEAR_EASE, so what is left is what every one of them is drawn by.
 */
const withoutTheEase = (text: string): string => {
  const out: string[] = [];
  let side: 'none' | 'ease' | 'other' = 'none';
  for (const line of text.split('\n')) {
    const word = line.trim();
    if (side === 'none' && word === '#ifdef NEAR_EASE') side = 'ease';
    else if (side === 'ease' && word === '#else') side = 'other';
    else if (side !== 'none' && word === '#endif') side = 'none';
    else if (side !== 'ease') out.push(line);
  }
  return out.join('\n');
};

/**
 * The text without the lines of the word nearblade: what stands from #ifdef NEAR_BLADE to its own #endif. And
 * without those of the word nearfill (decision (861)), from #ifdef NEAR_FILL to its own #endif, by the same pin.
 * And without those of the trial word farpaint (decision (849), point 10), from #ifdef FAR_PAINT to its #endif.
 */
const withoutTheBlade = (text: string): string => {
  const out: string[] = [];
  let deep = 0;
  for (const line of text.split('\n')) {
    const word = line.trim();
    // The word bladebody (decision (998), point 5) lays its lines under a mark of its own, NEAR_BODY, handed only
    // with the word nearblade: the lamps' lines stand outside the near blade's own place, so its mark is named here.
    // The word twigbark (decision (1020), point 3) lays its lines under a mark of its own, TWIG_BARK: named here too.
    // The clothed stem under a lamp (decision (1563), point 4 (b)) lays its lines under a mark of its own, STEM_LAMP:
    // named here too. The knee of a flashing lamp's light (decision (1700), point 3) lays its lines under a mark of
    // its own, BULB_KNEE: named here too. The pinned text itself stands as it stood.
    if (deep === 0 && (word === '#ifdef NEAR_BLADE' || word === '#ifdef NEAR_FILL' || word === '#ifdef FAR_PAINT' || word === '#ifdef NEAR_BODY' || word === '#ifdef TWIG_BARK' || word === '#ifdef STEM_LAMP' || word === '#ifdef BULB_KNEE')) deep = 1;
    else if (deep > 0 && /^#if/.test(word)) deep += 1;
    else if (deep > 0 && word === '#endif') deep -= 1;
    else if (deep === 0) out.push(line);
  }
  return out.join('\n');
};

const ofTheWord = (m: Told): string[] => Object.keys(m.defines).filter((k) => k.startsWith('CARD_LONE'));

describe("a finer cut of a room's greens stands behind the word finecut (decision (707), point 4)", () => {
  it('is a trial, off by itself, on under all, and left out by -finecut', () => {
    expect(LOOK_TRIALS).toContain('finecut');
    expect(LOOK_KEPT).not.toContain('finecut');
    expect(LOOK_WITH_ALL).toContain('finecut');
    // The pin was 37; the word nearfill is the thirty-eighth (decision (861), point 7).
    // The pin was 38; restneedle, roundblade and bladegreen are the thirty-ninth to the forty-first (decisions (909), point 4 and (910), point 2).
    // The pin was 41; toplay is the forty-second (decision (931), point 1).
    // The pin was 42; glowlast is the forty-third (decision (940), point 3).
    // The pin was 43; paleline is the forty-fourth (decision (946), point 3).
    // The pin was 51; limbbark is the fifty-second (decision (1047), point 5).
    expect(LOOK_WITH_ALL).toHaveLength(61);
    expect(LOOK_WITH_ALL[28]).toBe('finecut');
    expect([lookOn('finecut'), greensFineCut()]).toEqual([false, false]);
    lookFromAddress('?look=fraser,room,lights');
    expect([lookOn('finecut'), greensFineCut()]).toEqual([false, false]);
    lookFromAddress('?look=all');
    expect([lookOn('finecut'), greensFineCut()]).toEqual([true, true]);
    lookFromAddress('?look=all,-finecut');
    expect([lookOn('finecut'), greensFineCut()]).toEqual([false, false]);
    lookFromAddress('?look=all,finecut');
    expect([lookOn('finecut'), greensFineCut()]).toEqual([true, true]);
    expect(F.fineCut).toEqual({ least: 1 });
  });

  it('off, leaves today\'s frames: no card is told of it, and without its own lines the text is the one of today', () => {
    for (const words of [['fraser'], WITH_ALL] as const) {
      for (const word of words) setLook(word, true);
      const all = [...greens(), ...fir()];
      expect(all.some((m) => 'CARD' in m.defines)).toBe(true);
      for (const m of all) {
        expect(ofTheWord(m)).toEqual([]);
        // What the word adds stands between #ifdef CARD_LONE and #endif, and nowhere else.
        expect('NEAR_EASE' in m.defines).toBe(false);
        // The word nearblade (decision (849), point 3) added lines of its own between #ifdef NEAR_BLADE and #endif;
        // without them the text is still today's, by the same pin.
        expect(createHash('sha256').update(withoutTheBlade(withoutTheEase(withoutTheWord(m.text)))).digest('hex')).toBe(TODAY);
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
    expect(text).toContain('if (keptAbout < float(CARD_LONE)) discard;');
    // Its one read of the card's picture more stands behind the word: without its lines the program reads twice, as today.
    expect(text.match(/texture2D\(/g)).toHaveLength(3);
    expect(withoutTheWord(text).match(/texture2D\(/g)).toHaveLength(2);
    // The same pattern of sixteen steps and the same share of the cover as the pixel's own cut.
    expect(text.match(/int stepOf = 4 \* \(\(\(lo\.x \^ lo\.y\) << 1\) \| lo\.y\) \+ \(\(\(hi\.x \^ hi\.y\) << 1\) \| hi\.y\);/g)!.length).toBe(2);
    expect(text).toContain('least = mix(float(CARD_COMB), least, far);');
  });
});
