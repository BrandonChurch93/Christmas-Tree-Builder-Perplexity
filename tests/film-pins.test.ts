// The pins of the film (cut/pins.json, kept by tools/film-pins.mjs): what Node can say of the file without a browser.
// That each picture still has its pinned hash is the tool's own work, `npm run film:pins`, which draws.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import raw from '../config/showcase.json';
import pinsFile from '../cut/pins.json';
import pkg from '../package.json';
import type { Config } from '../src/core/config';

const config = raw as unknown as Config;
const pins = pinsFile.pins as { frame: number; look: string; tier: string; hash: string; head: string }[];

describe('the pins of the film', () => {
  it('are rows of a frame of the film, a look, a tier, a hash and the head it was taken at', () => {
    expect(pinsFile.schema).toBe('film-pins 1');
    expect(pins.length).toBeGreaterThan(0);
    for (const p of pins) {
      expect(Object.keys(p).sort(), `frame ${p.frame}`).toEqual(['frame', 'hash', 'head', 'look', 'tier']);
      expect(Number.isInteger(p.frame), `frame ${p.frame}`).toBe(true);
      // A frame of the film: the first is 0 and the last is one less than the count of frames.
      expect(p.frame, `frame ${p.frame}`).toBeGreaterThanOrEqual(0);
      expect(p.frame, `frame ${p.frame}`).toBeLessThan(config.film.frames);
      // A tier the config names.
      expect(Object.keys(config.tiers), `frame ${p.frame}`).toContain(p.tier);
      // A picture's hash as the page gives it: sixteen hex digits. A short commit hash: seven or more.
      expect(p.hash, `frame ${p.frame}`).toMatch(/^[0-9a-f]{16}$/);
      expect(p.head, `frame ${p.frame}`).toMatch(/^[0-9a-f]{7,40}$/);
      // The look switches as tools/still.mjs takes them: nothing, or names with commas between.
      expect(p.look, `frame ${p.frame}`).toMatch(/^([a-z]+(,[a-z]+)*)?$/);
    }
  });

  it('pin no frame twice with the same look and tier, and stand in the order of the film', () => {
    const keys = pins.map((p) => `${p.frame}|${p.look}|${p.tier}`);
    expect(new Set(keys).size).toBe(keys.length);
    for (let i = 1; i < pins.length; i += 1) expect(pins[i]!.frame, `row ${i}`).toBeGreaterThanOrEqual(pins[i - 1]!.frame);
  });

  it('are kept by one tool with one line in package.json, which exits 1 on a difference', () => {
    expect((pkg.scripts as Record<string, string>)['film:pins']).toBe('node tools/film-pins.mjs');
    const tool = readFileSync(new URL('../tools/film-pins.mjs', import.meta.url), 'utf8');
    // The tool reads this file, takes each pin through the still tool under the lock, and ends on what it found.
    expect(tool).toContain("join(root, 'cut', 'pins.json')");
    expect(tool).toContain("join(root, 'tools', 'still.mjs')");
    expect(tool).toContain("'flock'");
    expect(tool).toContain('process.exit(differ === 0 && failed === 0 ? 0 : 1)');
  });

  it('take the lock with its file closed before the command runs, as every tool that takes the lock by itself does', () => {
    // flock -o (the orders of Dec 16, 7:53 and 8:19 AM MT): a browser left behind by a job that died does not hold
    // the lock for the next job. Each of the ten tools that takes the lock by itself asks for it so: the film's
    // four, the gate, the look's four and the live sizes.
    const lines: Record<string, string> = {
      'film-pins.mjs': "['flock', '-o', '-w', wait, lock, ...still]",
      'film-loop.mjs': "['flock', '-o', '-w', wait, lock, ...own]",
      'shot-part.mjs': "spawnSync('flock', ['-o', '-w', wait, lock, 'node', ...words]",
      'whole-film.mjs': "spawnSync('flock', ['-o', '-w', '1500', LOCK, 'node',",
      'gate.mjs': "held ? ['-o', '-w', '1500', BROWSER_LOCK, 'npm', ...npmArgs]",
      'look-draws.mjs': "['flock', '-o', '-w', wait, lock, ...own]",
      'look-states.mjs': "['flock', '-o', '-w', wait, lock, ...own]",
      'look-needles.mjs': "['flock', '-o', '-w', wait, lock, ...own]",
      'look-lit.mjs': "spawnSync('flock', ['-o', '-n', lock, ...own]",
      'live-sizes.mjs': "spawnSync('flock', ['-o', '-w', '1500', BROWSER_LOCK, process.execPath, self, ...pass]",
    };
    for (const [name, line] of Object.entries(lines)) {
      const text = readFileSync(new URL(`../tools/${name}`, import.meta.url), 'utf8');
      expect(text, name).toContain(line);
      // No lock line of the tool is left without it (the live sizes also ask flock for its version: no lock there).
      expect(text.match(/'flock', (?!\['-o'|'-o'|\['--version'\])/g), name).toBeNull();
      expect(text.match(/\['-[wn]', [^\]]*LOCK/g), name).toBeNull();
    }
  });
});
