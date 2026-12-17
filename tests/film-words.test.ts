// The film's words (decisions (832) and (912)): the look words the film is drawn with, written down in two places
// for the Mac, the wrapper's one line and the handoff's text. This holds the two to the same words in the same order.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { lookAsked } from '../src/core/lookSettings';

const WORDS = ['all', 'nearneedle', 'quietbud', 'twigbrown', 'roundblade', 'bladegreen'];
const wrapper = readFileSync(new URL('../tools/mac/film.sh', import.meta.url), 'utf8');
const handoff = readFileSync(new URL('../tools/mac/MAC-RENDER-HANDOFF.md', import.meta.url), 'utf8');

describe('the film\'s words as they are written down for the Mac', () => {
  it('stand in one line of the wrapper, which a word of the shell may still replace', () => {
    const lines = wrapper.split('\n').filter((line) => line.startsWith('QUERY='));
    expect(lines).toEqual([`QUERY="\${CTB_QUERY:-format=hd&scene=blockout&look=${WORDS.join(',')}&fps=60}"`]);
  });

  it('are the same in the handoff\'s text, once', () => {
    const named = [...handoff.matchAll(/`look=([a-z,]+)`/g)].map((found) => found[1]);
    expect(named).toEqual([WORDS.join(',')]);
  });

  it('do no harm on a build that does not know one of them: an unknown word switches nothing on and throws nothing', () => {
    const known = lookAsked(WORDS);
    expect(lookAsked([...WORDS, 'awordnobuildknows'])).toEqual(known);
    expect(known.length).toBeGreaterThan(0);
  });
});
