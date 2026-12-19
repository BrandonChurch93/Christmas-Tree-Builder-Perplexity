// The look word `nearlamp` (decision (614), point 5): a lamp's light on the near needles, the thin make. At a
// nearer view (ratio 2 of the first view; no near needle is drawn at ratio 1) a pale lime wash stood round each
// lamp. With the word a lamp's near light there falls off nearer the lamp and goes by the needle's own tip, its
// mirror is a weaker warm point in place of a white dot, and the wide light of all the lamps is a quarter of
// itself. A trial, off, under no list. Numbers alone: no triangle, draw call, texture read or uniform more; with
// the word off the fir's program is made of the same lines as before.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookFromAddress, lookOn, lookSearch, lookSettings, setLook } from '../src/core/lookSettings';
import { facetDefines, nearlampAt, nearlampDefines, tightDefines, tipsDefines } from '../src/world/tree/fraser';

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL, 'tight', 'spread', 'tips', 'nearlamp'] as const) setLook(word, false);
});

describe('the look word nearlamp', () => {
  it('is a trial, off by itself, not kept and not under the word all', () => {
    expect(LOOK_TRIALS).toContain('nearlamp');
    // The trials after it are those of decision (630), in the order they came.
    expect(LOOK_TRIALS.slice(LOOK_TRIALS.indexOf('nearlamp')).slice(0, 2)).toEqual(['nearlamp', 'finecard']);
    expect(LOOK_KEPT).not.toContain('nearlamp');
    expect(LOOK_WITH_ALL).not.toContain('nearlamp');
    // The pin was 37; the word nearfill is the thirty-eighth (decision (861), point 7).
    // The pin was 38; restneedle, roundblade and bladegreen are the thirty-ninth to the forty-first (decisions (909), point 4 and (910), point 2).
    // The pin was 41; toplay is the forty-second (decision (931), point 1).
    // The pin was 42; glowlast is the forty-third (decision (940), point 3).
    // The pin was 43; paleline is the forty-fourth (decision (946), point 3).
    // The pin was 51; limbbark is the fifty-second (decision (1047), point 5).
    expect(LOOK_WITH_ALL).toHaveLength(61);
    expect(lookOn('nearlamp')).toBe(false);
    expect(lookAsked(['all'])).not.toContain('nearlamp');
    expect(lookAsked(['all', 'nearlamp'])).toContain('nearlamp');
  });

  it('is off as the page opens, and on by its own name beside the word all', () => {
    // A live page whose address has no look word opens as look=all once the flip's constant says so (lookSearch;
    // LOOK_OPENS_REAL, true on main): told here as true, whatever the constant reads on this branch.
    lookFromAddress(lookSearch('', true));
    expect(lookOn('tips')).toBe(true);
    expect(lookOn('nearlamp')).toBe(false);
    expect(nearlampDefines()).toEqual({});
    for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL] as const) setLook(word, false);
    lookFromAddress('?look=all,nearlamp');
    expect(lookOn('nearlamp')).toBe(true);
    expect(lookOn('tips')).toBe(true);
    expect(lookOn('spread')).toBe(true);
  });

  it('leaves the fir\'s program as it was with the word off, and the other words\' lines as they were with it on', () => {
    expect(nearlampDefines()).toEqual({});
    lookFromAddress('?look=all');
    const tips = tipsDefines();
    const facet = facetDefines();
    expect(nearlampDefines()).toEqual({});
    setLook('nearlamp', true);
    expect(tipsDefines()).toEqual(tips);
    expect(facetDefines()).toEqual(facet);
    expect(tightDefines()).toEqual({});
  });

  it('gives the near needles\' program its seven numbers with the word on', () => {
    const N = lookSettings.fraser.nearTrial;
    expect(N).toEqual({ soft: 0.25, gain: 1.2, tip: 0.6, tipPower: 2, mirror: 0.6, pale: 0, wide: 0.25 });
    expect(N.soft).toBeGreaterThan(0);
    expect(N.soft).toBeLessThan(1);
    expect(N.mirror).toBeLessThan(1);
    expect(N.pale).toBeLessThan(lookSettings.fraser.glintTrial.pale);
    expect(N.wide).toBeGreaterThan(0);
    expect(N.wide).toBeLessThan(1);
    setLook('nearlamp', true);
    expect(nearlampDefines()).toEqual({ NEARLAMP: '2.00', NEARLAMP_TIP: '0.600', NEARLAMP_SOFT: '0.0625', NEARLAMP_GAIN: '1.200', NEARLAMP_MIRROR: '0.600', NEARLAMP_PALE: '0.000', NEARLAMP_WIDE: '0.250' });
  });

  it('falls to half nearer the lamp, and goes by the needle\'s own tip', () => {
    const N = lookSettings.fraser.nearTrial;
    const soft = lookSettings.lights.pool.soft;
    // The pool's own form is soft^2 / (d^2 + soft^2): half at soft. The word's share lies over it. At `tip` of
    // the needle's length the share by the tip is 1.
    const light = (d: number): number => (nearlampAt(d, N.tip) * soft * soft) / (d * d + soft * soft);
    expect(light(0)).toBeCloseTo(N.gain, 10);
    expect(light(N.soft * soft)).toBeCloseTo(N.gain / 2, 10);
    expect(N.soft * soft).toBeLessThan(soft / 2);
    expect(nearlampAt(1, N.tip)).toBeCloseTo(N.gain * N.soft * N.soft, 3);
    expect(nearlampAt(1, N.tip)).toBeLessThan(0.1);
    let last = Infinity;
    for (const d of [0, 0.002, 0.005, 0.01, 0.017, 0.03, 0.045]) {
      const now = nearlampAt(d, N.tip);
      expect(now).toBeLessThan(last);
      last = now;
    }
    // The tip takes much, the foot none.
    expect(nearlampAt(0, 1) / N.gain).toBeCloseTo(1 / (N.tip * N.tip), 10);
    expect(nearlampAt(0, 1) / N.gain).toBeGreaterThan(2.7);
    expect(nearlampAt(0, 0.3) / N.gain).toBeCloseTo(0.25, 10);
    expect(nearlampAt(0, 0)).toBe(0);
    expect(nearlampAt(0, -0.2)).toBe(0);
  });

  it('adds its lines to the thin make\'s program with the word alone: no uniform, no texture read more', () => {
    const text = readFileSync(new URL('../src/world/tree/fraser.ts', import.meta.url), 'utf8');
    // (The paint is made by the word's own standing; the trial word needlespair makes a second paint with the lines
    // on, drawn where its needles stand: decision (747), point 4.)
    expect(text).toContain('...(level === LEVEL_THIN ? nearlampDefines(nearOn) : {})');
    expect(text).toContain("const material = paintOf(lookOn('nearlamp'));");
    expect(text.match(/#ifdef NEARLAMP\n/g)).toHaveLength(3);
    expect(text.match(/#if defined\(GLINT\) && defined\(NEARLAMP\)\n/g)).toHaveLength(1);
    // The one uniform of its name is not the word's: it stands behind NEARLAMP_STUDY, which a thin shoot is given
    // only where it can carry the body of the study of real needles (the words thinfront and thinall; decision
    // (654), point 3). With the word nearlamp alone the program has none of it.
    // (A second name, uNearEase, is the trial word needlesease's and stands behind NEAR_EASE, which only the eased make
    // of the pair is given: decision (758), point 4.)
    expect([...new Set(text.match(/uNear[A-Z]\w*/g)!)].sort()).toEqual(['uNearEase', 'uNearStudy']);
    expect(text).toContain('#ifdef NEAR_EASE\nuniform float uNearEase;');
    expect(text).toContain('#ifdef NEARLAMP_STUDY\nuniform vec2 uNearStudy;');
    // A PIN CHANGED, old and new (decision (893), point 4, the mend of the word restneedle: the fir's lighter make
    // takes the thin make's paint at rest, so it is given the study's two numbers too):
    //   old: const near = bodyFrom !== null && (lookOn('nearlamp') || pairs) ? new THREE.Vector2(...nearStudyOf(false)) : null;
    //   new: const near = (bodyFrom !== null || rests) && (lookOn('nearlamp') || pairs) ? new THREE.Vector2(...nearStudyOf(false)) : null;
    // `rests` is false without the word restneedle, which is off and outside the word all: the line then says what it said.
    expect(text).toContain("const rests = level === LEVEL_MID && crown && thinBody !== undefined && lookOn('restneedle');");
    expect(text).toContain("const near = (bodyFrom !== null || rests) && (lookOn('nearlamp') || pairs) ? new THREE.Vector2(...nearStudyOf(false)) : null;");
    expect(text).toContain("...(near && nearOn ? { NEARLAMP_STUDY: '' } : {})");
    expect(text).toContain('...(near && nearOn ? { uNearStudy: { value: near } } : {})');
    // Every line of the program that reads it lies behind that word.
    // (The words are followed as they nest: within NEARLAMP_STUDY the word needlesease has two sides of its own.)
    const sides: { study: boolean; behind: boolean }[] = [];
    let reads = 0;
    for (const row of text.split('\n')) {
      const outer = sides.length > 0 ? sides[sides.length - 1].behind : false;
      if (row.startsWith('#if')) sides.push({ study: row === '#ifdef NEARLAMP_STUDY', behind: outer || row === '#ifdef NEARLAMP_STUDY' });
      else if (row.startsWith('#else') && sides.length > 0) {
        const own = sides[sides.length - 1];
        if (own.study) own.behind = false;
      } else if (row.startsWith('#endif')) sides.pop();
      const behind = sides.length > 0 && sides[sides.length - 1].behind;
      if (/uNearStudy[.;]/.test(row)) {
        expect(behind, row).toBe(true);
        reads += 1;
      }
    }
    // Its own line, and each of its two reads on both sides of the word needlesease.
    expect(reads).toBe(5);
    // Two reads are the program's own; the third is finecut's, behind its own word (tests/look-finecut.test.ts).
    expect(text.match(/texture2D\(/g)).toHaveLength(3);
    // The near light: after the facet's share and the far shoots' tips, before tight's and before the light joins the pool.
    const line = 'bulbLight[i] *= float(NEARLAMP_GAIN) * float(NEARLAMP_SOFT) * (nearFar + uBulbPool.y) / (nearFar + float(NEARLAMP_SOFT) * uBulbPool.y) * (needle ? pow(max(along, 0.0) / float(NEARLAMP_TIP), float(NEARLAMP)) : 1.0);';
    expect(text).toContain(line);
    const at = text.indexOf(line);
    expect(at).toBeGreaterThan(text.indexOf('bulbLight[i] *= facetLit;'));
    expect(at).toBeGreaterThan(text.indexOf('pow(max(cardTone, 1e-4) / float(TIPS_MID), float(TIPS));'));
    expect(at).toBeLessThan(text.indexOf('bulbLight[i] *= float(TIGHT);'));
    expect(at).toBeLessThan(text.indexOf('pool += bulbLight[i] * ((green.x < 0.0'));
    // The mirror: its own colour and strength on a needle, set before the word warm strengthens it.
    const mirror = 'if (needle) mirrored = mix(bulbLight[i], vec3(dot(bulbLight[i], vec3(0.2126, 0.7152, 0.0722))), float(NEARLAMP_PALE)) * float(NEARLAMP_MIRROR);';
    expect(text).toContain(mirror);
    expect(text.indexOf(mirror)).toBeGreaterThan(text.indexOf('float(GLINT_PALE));'));
    expect(text.indexOf(mirror)).toBeLessThan(text.indexOf('mirrored *= uBulbWarm.x;'));
    // The wide light: its share is made once, only where a lamp's near light is drawn (not at Low), and the wide
    // light's own two lines stand as they were, reading the share by the wide light's name for those lines alone.
    const wide = 'vec3 nearWide = bulbFarAt(inTree) * (uBulbPool.w > 0.5 ? float(NEARLAMP_WIDE) : 1.0);\n#define bulbFarAt(at) nearWide\n#endif\n';
    expect(text).toContain(wide);
    const far = 'pool += bulbFarAt(inTree) * ((green.x < 0.0 ? albedo : green) * uPoolNeedle.z + uThrough * (through * uPoolNeedle.w))';
    expect(text.split(far).length).toBe(3);
    expect(text.indexOf(wide)).toBeLessThan(text.indexOf(far));
    expect(text).toContain(`${far};\n#endif\n#ifdef NEARLAMP\n#undef bulbFarAt\n#endif\n`);
    expect(text.match(/#undef bulbFarAt\n/g)).toHaveLength(1);
  });
});
