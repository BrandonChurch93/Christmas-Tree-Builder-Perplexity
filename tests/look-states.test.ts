// tools/look-states.mjs (decision (618), point 6): a look word that is off, tried in one state of the page, word off
// against word on, in one sitting of the browser. Held here without a browser: the tool's own list of frames
// (--plan), which opens no page, and the words of its text that keep a sitting under 4 minutes and under the lock.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const tool = new URL('../tools/look-states.mjs', import.meta.url).pathname;
const text = readFileSync(tool, 'utf8');
const plan = (...more: string[]) => {
  const run = spawnSync(process.execPath, [tool, ...more, '--plan'], { encoding: 'utf8' });
  return { status: run.status, lines: run.stdout.split('\n').filter((l) => l.startsWith('  ')), said: run.stdout + run.stderr };
};

describe('the tool that tries a look word in one state', () => {
  it('names the five states and the 4K window, each a sitting of eight frames at most, word off beside word on', () => {
    for (const state of ['cool', 'out', 'medium', 'phone', 'far', '4k']) {
      const p = plan('--state', state);
      expect(p.status, state).toBe(0);
      expect(p.lines.length, state).toBeGreaterThan(0);
      expect(p.lines.length, state).toBeLessThanOrEqual(8);
      const off = p.lines.filter((l) => l.includes('look=all |'));
      const on = p.lines.filter((l) => l.includes('look=all,nearlamp |'));
      expect(off.length + on.length, state).toBe(p.lines.length);
      expect(off.length, state).toBe(on.length);
      // Off, then on, pair by pair: a sitting cut short leaves whole pairs.
      p.lines.forEach((l, i) => expect(l.includes(i % 2 === 0 ? '-off-' : '-on-'), `${state} ${i}`).toBe(true));
      // Every frame's line names its bulbs.
      for (const l of p.lines) expect(l, state).toMatch(/800 micro bulbs (Warm|Cool) White/);
    }
  });

  it('draws each state as it is named', () => {
    expect(plan('--state', 'cool').lines.every((l) => l.includes('1440x900 at ratio 2, high') && l.includes('Cool White'))).toBe(true);
    expect(plan('--state', 'out').lines.every((l) => l.includes('1440x900 at ratio 2, high') && l.includes("the room's lights out"))).toBe(true);
    expect(plan('--state', 'medium').lines.every((l) => l.includes('1440x900 at ratio 2, medium'))).toBe(true);
    const phone = plan('--state', 'phone').lines;
    expect(phone.filter((l) => l.includes('390x844 at ratio 1.25, low')).length).toBe(2);
    expect(phone.filter((l) => l.includes('390x844 at ratio 2, high')).length).toBe(6);
    const far = plan('--state', 'far').lines;
    expect(far.every((l) => l.includes('at ratio 1,') && l.includes('turn 0 deg'))).toBe(true);
    expect(far.length).toBe(8);
    // The 4K window (decision (620), point 3): a sitting of its own, High at ratio 1, the pair at turn 0 first.
    const big = plan('--state', '4k').lines;
    expect(big.length).toBe(4);
    expect(big.every((l) => l.includes('3840x2160 at ratio 1, high'))).toBe(true);
    expect(big[0]).toContain('4k-off-0: look=all |');
    expect(big[1]).toContain('4k-on-0: look=all,nearlamp |');
    expect(far.some((l) => l.includes('3840x2160'))).toBe(false);
  });

  it('names the nearest view at the 4K window and at the window of the desk, one pair each, and the first view as it stands (decision (630), point 5)', () => {
    const near = plan('--state', '4knear', '--word', 'finecard').lines;
    expect(near.length).toBe(2);
    expect(near.every((l) => l.includes('3840x2160 at ratio 1, high') && l.includes('800 micro bulbs Warm White, 4K window, the nearest view') && l.includes('turn 0 deg'))).toBe(true);
    expect(near[0]).toContain('4knear-off-0: look=all |');
    expect(near[1]).toContain('4knear-on-0: look=all,finecard |');
    const desk = plan('--state', 'desk', '--word', 'thinfrom').lines;
    expect(desk.length).toBe(6);
    expect(desk.every((l) => l.includes('1440x900 at ratio 2, high') && l.includes('800 micro bulbs Warm White |'))).toBe(true);
    // The nearest view is told to the page by the state alone: the two nearest states name a closeness and no other.
    const code = readFileSync(tool, 'utf8');
    expect(code.match(/closer: 1/g)).toHaveLength(2);
    // The nearest view at the desk's window: one pair, and neither the first view's box nor its pale rule.
    const deskNear = plan('--state', 'desknear', '--word', 'finecard').lines;
    expect(deskNear.length).toBe(2);
    expect(deskNear.every((l) => l.includes('1440x900 at ratio 2, high') && l.includes('800 micro bulbs Warm White, the nearest view') && l.includes('turn 0 deg'))).toBe(true);
    expect(code).toContain("desknear: { says: 'the nearest view, 1440x900 at ratio 2', views: [{ id: '', ...DESK, box: null, pale: false,");
    expect(code).toContain('...(v.closer === undefined ? {} : { closer: v.closer })');
  });

  it('takes another word, one word alone and other turns; and refuses a state it does not know', () => {
    const p = plan('--state', 'out', '--word', 'tight', '--words', 'on', '--turns', '0,1,2,3,4,5');
    expect(p.lines.length).toBe(6);
    expect(p.lines.every((l) => l.includes('look=all,tight |') && l.includes('-on-'))).toBe(true);
    expect(p.lines[5]).toContain('turn 0.5 deg');
    expect(plan('--state', 'none').status).toBe(1);
    expect(plan('--state', 'cool', '--turns', '0.5').status).toBe(1);
  });

  it('draws the word ON with the smoothing off or as a still of more samples, the word off as ever (decision (700), point 6)', () => {
    // With no word the two sides have the same words and differ in the drawing alone.
    const off = plan('--state', 'desk', '--drawn', 'smoothoff');
    expect(off.lines.length).toBe(6);
    expect(off.lines.filter((l) => l.includes('-off-')).every((l) => l.includes('look=all | 1440x900'))).toBe(true);
    expect(off.lines.filter((l) => l.includes('-on-')).every((l) => l.includes('look=all | one sample, the smoothing off | 1440x900'))).toBe(true);
    expect(off.said).toContain('the word none (one sample, the smoothing off)');
    const still = plan('--state', 'desk', '--drawn', 'still2', '--words', 'on');
    expect(still.lines.length).toBe(3);
    expect(still.lines.every((l) => l.includes('look=all | a still of 2 samples |'))).toBe(true);
    // With a word, the word is on and drawn so.
    expect(plan('--state', 'desk', '--drawn', 'still4', '--word', 'tight', '--words', 'on').lines.every((l) => l.includes('look=all,tight | a still of 4 samples |'))).toBe(true);
    expect(plan('--state', 'desk', '--drawn', 'soft').status).toBe(1);
    // Not given, nothing moves: the word is nearlamp, one sample, the address as it was.
    expect(plan('--state', 'desk').lines.filter((l) => l.includes('-on-')).every((l) => l.includes('look=all,nearlamp | 1440x900'))).toBe(true);
    expect(text).toContain("smoothoff: { says: 'one sample, the smoothing off', query: '&smooth=off', samples: null }");
    expect(text).toContain("query: `format=preview&scene=blockout&look=${encodeURIComponent(f.look)}${f.drawn?.query ?? ''}`");
  });

  it('keeps a sitting under 4 minutes and under the browser lock, and opens no page for the plan', () => {
    expect(text).toContain('const LIMIT = 225;');
    expect(text).toContain('const END = 236;');
    expect(text).toContain("process.env.CTB_BROWSER_LOCK ?? '/tmp/ctb-browser.lock'");
    expect(text).toContain("['flock', '-o', '-w', wait, lock, ...own]");
    // The browser's library is read in the sitting alone, never for the plan.
    expect(text).not.toMatch(/^import .*lib\/browser\.mjs/m);
    expect(text).toContain("await import('./lib/browser.mjs')");
    // A frame is drawn as tools/still.mjs draws a still for a window, the level set by name.
    expect(text).toContain("window.__CTB.still({ tier: 'look', time: 0, ...(samples === null ? {} : { samples }) })");
    expect(text).toContain('window.__CTB.setLevel(level);');
  });
});
