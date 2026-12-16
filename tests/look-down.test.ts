// A bulb that is down or out is never a black disc (decision (809), point 2): far it is not drawn, near it is a dark glass.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { shownLevel } from '../src/world/lights/motion';
import { setColours } from '../src/world/lights/standin';
import { BULB_FLOATS, windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

const WORDS = ['fraser', 'lights', 'spark', 'showmotion'] as const;

afterEach(() => {
  for (const word of WORDS) setLook(word, false);
});

function strung(amount: number) {
  for (const word of WORDS) setLook(word, true);
  const tree = growTree('fraser', 7.5, config.seed);
  const strand = windStrand(tree, amount, config.seed);
  const bulbs = buildBulbs(tree, strand, 'micro', setColours('candy', ''));
  const material = bulbs.mesh.material as THREE.ShaderMaterial;
  const burns = (material.uniforms.tLit!.value as THREE.DataTexture).image.data as Float32Array;
  return { strand, bulbs, material, burns };
}

describe('a bulb that is down or out', () => {
  it('tells the glass how far each bulb burns, beside its colour: 1 for every bulb of a steady strand', () => {
    const { bulbs, material, burns } = strung(120);
    expect(burns).toHaveLength(120);
    expect([...burns].every((b) => b === 1)).toBe(true);
    bulbs.setTime(3.7, 'steady', 1);
    expect([...burns].every((b) => b === 1)).toBe(true);
    // The glass reads it by the bulb's own number, so the pick's fine glass reads the same bulb's.
    expect(material.vertexShader).toContain('vLit = min(1.0, texelFetch(tLit, ivec2(gl_InstanceID, 0), 0).r);');
    bulbs.dispose();
  });

  it('far, its cover falls with how far it burns, so a bulb at nought is not drawn; a burning one keeps its whole cover', () => {
    const { bulbs, material } = strung(120);
    // 1 - far * (1 - burns): 1 for a bulb that burns whole (the same picture as before), nought for a far bulb that is out.
    expect(material.fragmentShader).toContain('share *= 1.0 - vFar * (1.0 - vLit);');
    expect(material.fragmentShader.indexOf('share *= 1.0 - vFar * (1.0 - vLit);')).toBeLessThan(material.fragmentShader.indexOf('if (share <= 0.0) discard;'));
    bulbs.dispose();
  });

  it('near, it is a dark glass and not black: a small colour of its own where it does not burn, none where it burns', () => {
    const { bulbs, material } = strung(120);
    const down = material.uniforms.uDown!.value as THREE.Vector3;
    expect(down.toArray()).toEqual(lookSettings.lights.micro.down);
    expect(Math.min(...down.toArray())).toBeGreaterThan(0);
    expect(Math.max(...down.toArray())).toBeLessThan(0.05);
    expect(material.fragmentShader).toContain('uDown * ((1.0 - vLit) * vNear');
    bulbs.dispose();
  });

  it('follows the motion and the switch: twinkle puts some bulbs at nought and leaves some whole; a strand switched off is all nought', () => {
    const { strand, bulbs, burns } = strung(120);
    bulbs.setTime(10, 'twinkle', 1);
    for (let i = 0; i < 120; i += 1) expect(burns[i]).toBe(Math.fround(shownLevel('twinkle', i, strand.bulbs[i * BULB_FLOATS + 3]!, 10)));
    expect([...burns].some((b) => b === 0)).toBe(true);
    expect([...burns].some((b) => b === 1)).toBe(true);
    bulbs.setTime(10, 'steady', 0);
    expect([...burns].every((b) => b === 0)).toBe(true);
    bulbs.dispose();
  });
});
