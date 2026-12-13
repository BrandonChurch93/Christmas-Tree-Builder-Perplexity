// The level a live page starts at reaches the scene (src/main.ts). The scene starts at high by itself; the page
// picks its level from the address or from the pointer and the screen, and must hand it on before the first frame.
// Drawn: node tools/ui-check.mjs --level start. Measured with it: npm run measure -- --budget.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { firstDesign } from '../src/app/design';
import { createBlockout } from '../src/scenes/blockout';
import { levelAsk } from '../src/scenes/levels';

const config = raw as unknown as Config;

describe('the level a page starts at', () => {
  it('is not the scene\'s until the scene is told: a scene left alone stands at high', () => {
    const scene = createBlockout(config, firstDesign(config.catalogue, config.defaults));
    expect(scene.level).toBe('high');
    scene.setLevel('low');
    expect(scene.level).toBe('low');
    expect(scene.treeDetail).toBe(levelAsk(config.levels, 'low').detail);
  });

  it('is handed to the scene by the live page once the page\'s entry is set, before the loop starts', () => {
    const main = readFileSync('src/main.ts', 'utf8');
    const line = "if (mode === 'live') api.setLevel(level);";
    expect(main.split(line).length - 1).toBe(1);
    const at = main.indexOf(line);
    expect(at).toBeGreaterThan(main.indexOf('const api = installApi('));
    expect(at).toBeLessThan(main.indexOf("if (mode === 'capture') {"));
    expect(at).toBeLessThan(main.indexOf('const loop = (now: number)'));
  });
});
