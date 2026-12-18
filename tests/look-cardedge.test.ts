// THE CARD ON ITS EDGE (decisions (1469) and (1484); a TRIAL). A far shoot is two flat cards crossed along the
// shoot. A card that turns its edge to the lens has its whole picture squeezed into a line: level lines one dot
// high on a tablet, striped ribbons at the nearest view. With the trial word `cardedge`, off and outside the word
// all, a card's cover falls to nothing as it turns its edge to the lens (lookSettings.ts, THE CARD ON ITS EDGE;
// fraser.card.edge). Held here: the word is a trial; its numbers; without the word no material of the fir takes
// the define and the shader's text is the text it was; with it only a material that draws cards takes it; and
// every row that reads the word's numbers stands behind the define, so High, a kept frame and the film are as
// they were while the word is off.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildFraserTwigs, type FraserTwigs } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';

const F = lookSettings.fraser;
const WITH_ALL = ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const;

afterEach(() => {
  lookFromAddress('');
  for (const word of [...WITH_ALL, 'cardedge'] as const) setLook(word, false);
});

interface Told {
  defines: Record<string, unknown>;
  text: string;
  edge: number[] | null;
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
  const list = [...found].map((m) => ({ defines: { ...m.defines }, text: m.fragmentShader, edge: m.uniforms.uCardOnEdge ? (m.uniforms.uCardOnEdge.value as THREE.Vector4).toArray() : null }));
  built.dispose();
  return list;
};

const fir = (words: string): Told[] => {
  lookFromAddress(words);
  return drawnOf(buildFraserTwigs(growTree('fraser', 6, config.seed), F.modelSeed));
};

/** The text with every block of the define cut out of it. */
const withoutBlocks = (text: string): string => text.replace(/#ifdef CARD_ON_EDGE\n[\s\S]*?#endif\n/g, '');

describe('the card on its edge: the trial word cardedge', () => {
  it('is a trial, off and outside the word all, and its numbers stand in their order', () => {
    expect(LOOK_TRIALS).toContain('cardedge');
    expect(LOOK_WITH_ALL).not.toContain('cardedge');
    expect(LOOK_KEPT).not.toContain('cardedge');
    lookFromAddress('?look=all');
    expect(lookOn('cardedge')).toBe(false);
    lookFromAddress('?look=all,cardedge');
    expect(lookOn('cardedge')).toBe(true);
    const E = F.card.edge;
    expect(E.from).toBeGreaterThanOrEqual(0);
    expect(E.full).toBeGreaterThan(E.from);
    // A card seen at 37 degrees off its edge or more is drawn whole: six tenths of its breadth is before the lens.
    expect(E.full).toBeLessThanOrEqual(0.6);
    expect(E.endFrom).toBeGreaterThanOrEqual(0);
    expect(E.endFull).toBeGreaterThanOrEqual(E.endFrom);
    expect(E.endFull).toBeLessThanOrEqual(0.5);
  });

  it('gives no material the define without the word, and with it the materials that draw cards and no other', () => {
    const before = fir('?look=all');
    expect(before.length).toBeGreaterThan(0);
    for (const m of before) expect('CARD_ON_EDGE' in m.defines).toBe(false);
    const after = fir('?look=all,cardedge');
    expect(after.length).toBe(before.length);
    expect(after.some((m) => 'CARD' in m.defines)).toBe(true);
    for (const m of after) expect('CARD_ON_EDGE' in m.defines).toBe('CARD' in m.defines);
    // Every other define is as it was.
    const plain = (m: Told): string => JSON.stringify(Object.entries(m.defines).filter(([k]) => k !== 'CARD_ON_EDGE').sort());
    expect(after.map(plain).sort()).toEqual(before.map(plain).sort());
  });

  it('leaves the shader\'s text as it was, every row of the word behind the define', () => {
    const before = fir('?look=all');
    const after = fir('?look=all,cardedge');
    expect(after.map((m) => m.text).sort()).toEqual(before.map((m) => m.text).sort());
    for (const m of after) {
      expect(m.text).toContain('#ifdef CARD_ON_EDGE');
      const rest = withoutBlocks(m.text);
      expect(rest).not.toContain('CARD_ON_EDGE');
      expect(rest).not.toContain('uCardOnEdge');
      expect(rest).not.toContain('onEdgeKeep');
    }
  });

  it('tells the shader the word\'s numbers', () => {
    const E = F.card.edge;
    for (const m of fir('?look=all,cardedge')) expect(m.edge).toEqual([E.from, E.full, E.endFrom, E.endFull]);
  });
});
