import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { copy } from '../src/ui/copy';
import { createShutter, type PhotoTaking } from '../src/ui/photo';

/** A taking that writes down what was asked of it, in order. `draw` waits for `go` and may fail. */
function taking(fail = false): { said: string[]; steps: PhotoTaking<string>; go: () => void } {
  const said: string[] = [];
  let go: () => void = () => {};
  const drawn = new Promise<void>((done) => {
    go = done;
  });
  return {
    said,
    go: () => go(),
    steps: {
      hold: (on) => said.push(on ? 'held' : 'free'),
      say: () => said.push('the line'),
      paint: async () => {
        said.push('one paint');
      },
      draw: async () => {
        said.push('the draw');
        await drawn;
        if (fail) throw new Error('no picture');
        return 'photo';
      },
      saved: (shot) => said.push(`saved ${shot}`),
    },
  };
}

describe('the sign while the photo is drawn (decision (507), point 4)', () => {
  it('says the line, paints once, draws, then saves, with the shutter held from the press to the end', async () => {
    const t = taking();
    const press = createShutter(t.steps);
    const first = press();
    // Before anything is awaited: the shutter is held and the line is said, and nothing is drawn yet.
    expect(t.said).toEqual(['held', 'the line', 'one paint']);
    t.go();
    expect(await first).toBe(true);
    expect(t.said).toEqual(['held', 'the line', 'one paint', 'the draw', 'saved photo', 'free']);
  });

  it('takes no second press while a photo is made, and takes the next one after it', async () => {
    const t = taking();
    const press = createShutter(t.steps);
    const first = press();
    expect(await press()).toBe(false);
    expect(await press()).toBe(false);
    t.go();
    expect(await first).toBe(true);
    expect(t.said.filter((s) => s === 'the draw')).toHaveLength(1);
    expect(t.said.filter((s) => s === 'the line')).toHaveLength(1);
    expect(await press()).toBe(true);
    expect(t.said.filter((s) => s === 'the draw')).toHaveLength(2);
    expect(t.said[t.said.length - 1]).toBe('free');
  });

  it('frees the shutter when the draw fails, saves nothing, and hands the failure on', async () => {
    const t = taking(true);
    const press = createShutter(t.steps);
    const first = press();
    t.go();
    await expect(first).rejects.toThrow('no picture');
    expect(t.said).toEqual(['held', 'the line', 'one paint', 'the draw', 'free']);
    // Free again: the next press is taken (and fails the same way here).
    await expect(press()).rejects.toThrow('no picture');
    expect(t.said.filter((s) => s === 'held')).toHaveLength(2);
  });

  it('is what the page presses: the line of the copy, both buttons of the photo bar held, the draw nowhere else', () => {
    const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
    expect(copy.added.photoMaking).toBe('Taking the photo');
    expect(copy.added.photoMaking).not.toBe(copy.added.photoSaved);
    expect(mount).toContain('const save = createShutter({');
    expect(mount).toContain('say: () => say(copy.added.photoMaking),');
    expect(mount).toContain("$$('#photo [data-a=\"save\"]')");
    expect(mount).toContain("b.setAttribute('aria-disabled', 'true')");
    expect(mount).toContain("b.removeAttribute('aria-disabled')");
    // The shutter and the Save button both carry the action, and the photo is asked of the host at one place alone.
    expect(mount.split('data-a="save"').length - 1).toBe(3);
    expect(mount.split('host.photo(').length - 1).toBe(1);
    expect(mount).toContain('draw: () => host.photo(host.view().photoFrame),');
    // The line said last is the saved one, after the file is offered.
    const saved = mount.slice(mount.indexOf('saved: (shot) => {'));
    expect(saved.indexOf('a.click();')).toBeGreaterThan(0);
    expect(saved.indexOf('say(copy.added.photoSaved);')).toBeGreaterThan(saved.indexOf('a.click();'));
  });
});
