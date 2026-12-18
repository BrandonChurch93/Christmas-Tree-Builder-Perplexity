// The contrast of text on glass (kit/07-QUALITY-BAR.md, Interface: at least 4.5 to 1). Plain arithmetic on the style
// sheet's own colours, no browser: every colour a piece of text is drawn in, laid on every glass it stands on, with the
// room behind the glass taken as one named ground.
//
// The ground: mid grey, 128 of 255. It is lighter than the mean light behind the panel in every approved room once
// the glass has blurred it (the lightest, the cabin of S3, reads 99; the living room of S1e 58; the studio of S4 12).
// It is not the lightest spot there is: the fire of the approved living room reads 240, 211, 175 once blurred, and the
// last test here keeps what the grey text reads over it, so the number is known and not forgotten.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type Rgb = [number, number, number];
interface Paint {
  rgb: Rgb;
  alpha: number;
}

const css = readFileSync('src/ui/ui.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

function paint(text: string): Paint {
  const hex = /^#([0-9a-f]{6})$/i.exec(text.trim());
  if (hex) {
    const n = parseInt(hex[1] as string, 16);
    return { rgb: [n >> 16, (n >> 8) & 255, n & 255], alpha: 1 };
  }
  const m = /^rgba\((\d+),(\d+),(\d+),([\d.]+)\)$/.exec(text.trim());
  if (!m) throw new Error(`not a colour: ${text}`);
  return { rgb: [Number(m[1]), Number(m[2]), Number(m[3])], alpha: Number(m[4]) };
}

function token(name: string): Paint {
  const m = new RegExp(`--${name}:([^;]+);`).exec(css);
  if (!m) throw new Error(`no token --${name}`);
  return paint(m[1] as string);
}

/** The background of the first rule with this selector. */
function ground(selector: string): Paint {
  const at = css.indexOf(`${selector}{`);
  if (at < 0) throw new Error(`no rule ${selector}`);
  const m = /background:(rgba\([^)]+\))/.exec(css.slice(at, css.indexOf('}', at)));
  if (!m) throw new Error(`no background in ${selector}`);
  return paint(m[1] as string);
}

const over = (top: Paint, under: Rgb): Rgb => top.rgb.map((c, i) => top.alpha * c + (1 - top.alpha) * (under[i] as number)) as Rgb;
const linear = (c: number): number => (c / 255 <= 0.04045 ? c / 255 / 12.92 : Math.pow((c / 255 + 0.055) / 1.055, 2.4));
const light = (c: Rgb): number => 0.2126 * linear(c[0]) + 0.7152 * linear(c[1]) + 0.0722 * linear(c[2]);
function contrast(text: Paint, glass: Paint, room: Rgb): number {
  const under = over(glass, room);
  const a = light(over(text, under));
  const b = light(under);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const MID_GREY: Rgb = [128, 128, 128];
const FIRE: Rgb = [240, 211, 175];
const LEAST = 4.5;

/** Every glass text stands on, and the colours text is drawn in on it. */
const GLASSES: { name: string; glass: Paint; text: string[] }[] = [
  { name: "the panel's head", glass: token('glass-a'), text: ['ink', 'ink-2', 'ink-3', 'gold', 'gold-hi'] },
  { name: "the panel's foot", glass: token('glass-b'), text: ['ink', 'ink-2', 'ink-3', 'gold', 'gold-hi'] },
  { name: 'a pill', glass: ground('.pill'), text: ['ink', 'ink-2'] },
  { name: "photo mode's bar", glass: ground('#photo .bar'), text: ['ink', 'ink-2'] },
  { name: "the ornament's tag", glass: ground('#marker .mk-tag'), text: ['ink', 'ink-2'] },
  { name: 'the armed word under the ring', glass: ground('#marker .mk-word'), text: ['ink'] },
  { name: 'the short line said once', glass: ground('#toast'), text: ['ink'] },
];

describe('the contrast of text on glass', () => {
  it('reads the colours it measures from the style sheet', () => {
    expect(token('ink')).toEqual({ rgb: [244, 236, 221], alpha: 1 });
    expect(token('ink-3').rgb).toEqual([244, 236, 221]);
    expect(token('glass-a').alpha).toBeGreaterThan(0.5);
    expect(ground('.pill').alpha).toBeGreaterThan(0.5);
  });

  it('is at least 4.5 to 1 for every colour of text on every glass, over a room of mid grey', () => {
    const low: string[] = [];
    for (const g of GLASSES) {
      for (const t of g.text) {
        const c = contrast(token(t), g.glass, MID_GREY);
        if (c < LEAST) low.push(`${t} on ${g.name}: ${c.toFixed(2)}`);
      }
    }
    expect(low).toEqual([]);
  });

  it('is at least 4.5 to 1 for every colour of text on the panel over a dark room too', () => {
    for (const g of GLASSES.slice(0, 2)) {
      for (const t of g.text) expect(contrast(token(t), g.glass, [0, 0, 0]), `${t} on ${g.name}`).toBeGreaterThanOrEqual(LEAST);
    }
  });

  it("draws every piece of text in one of the colours measured here: no rule sets a text colour of its own that is fainter than the grey text's", () => {
    const faint = [...css.matchAll(/[;{]color:rgba\(244,236,221,([\d.]+)\)/g)].map((m) => Number(m[1])).filter((a) => a < token('ink-3').alpha);
    expect(faint).toEqual([]);
  });

  it('keeps what is known of the lightest spot: over the fire of the approved living room the grey text is under the bar on the head of the panel', () => {
    expect(contrast(token('ink-3'), token('glass-a'), FIRE)).toBeCloseTo(3.73, 1);
    expect(contrast(token('ink-3'), token('glass-b'), FIRE)).toBeCloseTo(4.61, 1);
    expect(contrast(token('ink-2'), token('glass-a'), FIRE)).toBeGreaterThanOrEqual(LEAST);
  });
});

// kit/02-SUBJECT.md, The app: "Interface surfaces are never pure black or pure white." The style sheet is read as text.
// A mask is not a surface (its black is what is kept of the piece under it, not a colour drawn), and a white or a
// black let through in part (a line of light on a tile, a shadow) or mixed into a colour is not a pure one.
describe('no surface of the interface is pure white or pure black', () => {
  const drawn = css.replace(/(-webkit-)?mask-image:[^;}]*/g, '').replace(/color-mix\((?:[^()]|\([^()]*\))*\)/g, '');

  it('names no pure white and no pure black as a colour drawn', () => {
    const pure = [
      ...drawn.matchAll(/#(?:fff|ffffff|000|000000)\b|\brgb\((?:255,\s*255,\s*255|0,\s*0,\s*0)\)|\brgba\((?:255,\s*255,\s*255|0,\s*0,\s*0),\s*1(?:\.0+)?\)|[:\s,(](?:white|black)\b(?!-)/gi),
    ].map((m) => m[0]);
    expect(pure).toEqual([]);
  });

  it("draws the shutter's flash in the lightest colour of the approved page, as long and as strong as before", () => {
    expect(/--glow:#FFFBF0;/.test(css)).toBe(true);
    expect(/#flash\{[^}]*background:var\(--glow\)/.test(css)).toBe(true);
    expect(css.includes('#flash.go{animation:flash .32s ease-out}')).toBe(true);
    expect(css.includes('@keyframes flash{0%{opacity:.5}100%{opacity:0}}')).toBe(true);
    expect(/\.shutter:hover i\{background:var\(--glow\)\}/.test(css)).toBe(true);
  });
});
