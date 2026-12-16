import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';

// The steps finer than the first view holds (Decision (624)). The surfaces drawn by rule were fitted at 1600 across
// and ran out of detail on a screen of 3840. Each cure adds a finer step by rule, drawn by its own width on the
// screen: none at two picture points or less, whole at four, and sized so that the first view at 1600 across draws
// none of it. Constants of the text, no uniform, and drawn by the same rule at every level.
describe('the steps finer than the first view holds', () => {
  const plan = roomPlan('living');
  const text = readFileSync(new URL('../src/world/rooms/living.ts', import.meta.url), 'utf8');
  const set = roomSettings.living;
  const materials = (room: ReturnType<typeof buildLivingRoom>): THREE.ShaderMaterial[] => {
    const seen = new Set<THREE.ShaderMaterial>();
    room.group.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (material && material.defines && 'SHELF_SHADE' in material.defines) seen.add(material);
    });
    return [...seen];
  };
  // The most picture points a metre of the surface covers in the first view and at the hero lens, 1600 across
  // (counted in the stills at 3840 across and divided by 2.4): the chair's nearest face.
  const CHAIR_NEAREST_AT_1600 = 479;
  const HIDE = { on: true, cells: 250, tone: 0.12, gleam: 0.8, pull: [8, 0.26] };
  const PULL_WORD = `vec2(${HIDE.pull[0]!.toFixed(4)}, ${HIDE.pull[1]!.toFixed(4)})`;
  const KNIT = { on: true, cells: 250, tone: 0.4, furrow: 0.4 };
  const BOOK = { on: true, lines: 2, words: 2.5, rule: 0.014, tooled: 0.9, tool: [0.009, 0.25, 0.75] };
  const TOOL_WORD = `vec3(${BOOK.tool[0]!.toFixed(4)}, ${BOOK.tool[1]!.toFixed(4)}, ${BOOK.tool[2]!.toFixed(4)})`;
  const BOOK_WORD = `vec4(${BOOK.lines.toFixed(4)}, ${BOOK.words.toFixed(4)}, ${BOOK.rule.toFixed(4)}, ${BOOK.tooled.toFixed(4)})`;
  const BOOK_TALLEST_AT_1600 = 130;
  const YARN = { step: 3, knot: 0.2, fill: 2.5, weave: 0.3, rows: [60, 2.5], streak: [150, 10, 0.5], wear: [60, 45], lie: [0.25, 12] };
  const HIDE_WORD = `vec3(${HIDE.cells.toFixed(4)}, ${HIDE.tone.toFixed(4)}, ${HIDE.gleam.toFixed(4)})`;
  const KNIT_WORD = `vec3(${KNIT.cells.toFixed(4)}, ${KNIT.tone.toFixed(4)}, ${KNIT.furrow.toFixed(4)})`;

  it('draws a cell by its own width on the screen, the narrower way: none at two picture points or less, whole at four', () => {
    expect(text).toContain('float wide = 1.0 / (cells * max(max(length(dFdx(q)), length(dFdy(q))), 0.0000001));');
    expect(text).toContain('float drawn = smoothstep(2.0, 4.0, wide);');
    // Where none is drawn nothing is read, and a cell moves its surface about a mean of 0.
    expect(text).toContain('if (drawn <= 0.0) return 0.0;');
    expect(text).toContain('return drawn * (2.0 * mix(na, nb, f.z) - 1.0);');
    // The grid closes on itself, so the numbers it is told by stay small.
    expect(text).toContain('vec3 a = mod(i, 128.0), b = mod(i + 1.0, 128.0);');
  });

  it('the chair: the hide\'s pebble, the wool\'s fuzz and a stitch\'s furrow stand on, and none is drawn at 1600 across', () => {
    const hide = set.armchair.hide.finer, knit = set.armchair.knit.finer;
    expect(hide).toEqual(HIDE);
    expect(knit).toEqual(KNIT);
    // A cell stays under two picture points on the chair's nearest face, and a stitch under four.
    for (const cells of [hide.cells, knit.cells]) expect(CHAIR_NEAREST_AT_1600 / cells).toBeLessThan(2);
    expect(CHAIR_NEAREST_AT_1600 * set.armchair.knit.stitch).toBeLessThan(4);
    expect(text).toContain('float held = smoothstep(4.0, 6.0, uKnit.w / max(length(vec2(dFdx(vUv.y), dFdy(vUv.y))), 0.00001));');
    // The older grain and the stitches stand where they stood.
    expect(set.armchair.hide.grain).toEqual([160, 0.06]);
    expect(set.armchair.knit.stitch).toBe(0.008);
    expect(set.armchair.knit.stitches).toBe(0.26);
  });

  it('the chair: they are constants of the text on every material of the surface text, and no uniform', () => {
    const all = materials(buildLivingRoom(plan));
    expect(all.length).toBeGreaterThan(10);
    for (const m of all) {
      expect(m.defines?.HIDE_FINER).toBe(HIDE_WORD);
      expect(m.defines?.HIDE_PULL).toBe(PULL_WORD);
      expect(m.defines?.KNIT_FINER).toBe(KNIT_WORD);
    }
    expect(text).not.toMatch(/uniform\s+\w+\s+(?:\w+,\s*)*(HIDE_FINER|HIDE_PULL|KNIT_FINER|uHideFiner|uHidePull|uKnitFiner)\b/);
    // Each is read in one place: the hide's in the tone and the gleam, the wool's in the tone.
    expect(text).toContain('float pebble = finerCell(p, HIDE_FINER.x);');
    // A line of pull is a cell drawn long down an upright face; a face that looks up has none.
    expect(text).toContain('float pull = HIDE_PULL.y * (1.0 - w.y) * finerCell(vec3(p.x, p.y / HIDE_PULL.x, p.z) + 13.7, HIDE_FINER.x);');
    expect(text).toContain('albedo *= 1.0 + HIDE_FINER.y * pebble + pull;');
    expect(text).toContain('gloss *= 1.0 + HIDE_FINER.z * pebble + pull;');
    expect(text).toContain('albedo *= (1.0 + KNIT_FINER.y * finerCell(p, KNIT_FINER.x)) * (1.0 - KNIT_FINER.z * held * inBody * (stitch * stitch * stitch - 0.27));');
    expect(text.split('HIDE_FINER.x').length - 1).toBe(2);
    expect(text.split('KNIT_FINER.x').length - 1).toBe(1);
  });

  it('the chair: each is off by its word, and the text then reads nothing of it', () => {
    const hide = set.armchair.hide.finer as { on: boolean }, knit = set.armchair.knit.finer as { on: boolean };
    hide.on = false;
    knit.on = false;
    try {
      for (const m of materials(buildLivingRoom(plan))) {
        expect(m.defines?.HIDE_FINER).toBe(`vec3(${HIDE.cells.toFixed(4)}, 0.0000, 0.0000)`);
        expect(m.defines?.HIDE_PULL).toBe(`vec2(${HIDE.pull[0]!.toFixed(4)}, 0.0000)`);
        expect(m.defines?.KNIT_FINER).toBe(`vec3(${KNIT.cells.toFixed(4)}, 0.0000, 0.0000)`);
      }
    } finally {
      hide.on = true;
      knit.on = true;
    }
    expect(text).toContain('if (HIDE_FINER.y + HIDE_FINER.z + HIDE_PULL.y > 0.0) {');
    expect(text).toContain('if (KNIT_FINER.y + KNIT_FINER.z > 0.0) {');
  });

  it('the bookcases: the spines\' gilt rules, small tools and lines of lettering stand on, constants of the text, each drawn by its own stroke\'s width', () => {
    const word = set.bookcase.spine.finer;
    expect(word).toEqual(BOOK);
    for (const m of materials(buildLivingRoom(plan))) {
      expect(m.defines?.BOOK_FINER).toBe(BOOK_WORD);
      expect(m.defines?.BOOK_TOOL).toBe(TOOL_WORD);
    }
    expect(text).not.toMatch(/uniform\s+\w+\s+(?:\w+,\s*)*(BOOK_FINER|BOOK_TOOL|uBookFiner|uBookTool)\b/);
    // The picture points in a book's height and in half a spine's breadth.
    expect(text).toContain('float perUp = 1.0 / max(length(vec2(dFdx(vUv.y), dFdy(vUv.y))), 0.000001);');
    expect(text).toContain('float perAcross = 0.5 / max(length(vec2(dFdx(vUv.x), dFdy(vUv.x))), 0.000001);');
    // A rule on each side of each raised band; between the bands one small tool, three to the spine's breadth.
    expect(text).toContain('float ruled = step(0.5, f) * step(f, parts - 0.5) * smoothstep(2.0, 4.0, BOOK_FINER.z * perUp);');
    expect(text).toContain('float rule = ruled * step(0.5 * wide, past) * step(past, 1.5 * wide);');
    expect(text).toContain('* smoothstep(2.0, 4.0, 2.0 * BOOK_TOOL.y * min(perAcross / 1.5, BOOK_TOOL.x / max(length(vec2(dFdx(p.y), dFdy(p.y))), 0.0000001)));');
    expect(text).toContain('float tool = tooled * step(abs(fract(c.x) - 0.5) + abs(fract(c.y) - 0.5), BOOK_TOOL.y);');
    // The leather is lowered by what the gilt adds on the mean, so a spine keeps its light.
    expect(text).toContain('float mean = uGilt.z * (ruled * 2.0 * BOOK_FINER.z * (parts - 1.0) + tooled * 2.0 * BOOK_TOOL.y * BOOK_TOOL.y);');
    expect(text).toContain('albedo = mix(albedo, uGiltCol, uGilt.z * (1.0 - band) * max(rule, tool)) * was / max(was + mean * (gilt - was), 0.000001);');
    // The lettering in lines of words, its strength raised by the share cut away.
    expect(text).toContain('float heldLine = smoothstep(2.0, 4.0, 0.188 * (uSpinePanel.y - uSpinePanel.x) / BOOK_FINER.x * perUp);');
    expect(text).toContain('return vec4(step(abs(fract(line) - 0.5), 0.235) * runs, word, heldLine, heldWord);');
    // The fence: the tallest book stands about 128 picture points high in the first view at 1600 across (counted
    // in the still); a rule and a line of lettering stay under two points there, so nothing of them is drawn.
    expect(word.rule * BOOK_TALLEST_AT_1600).toBeLessThan(2);
    expect(((0.188 * (set.bookcase.spine.panel.to - set.bookcase.spine.panel.from)) / word.lines) * BOOK_TALLEST_AT_1600).toBeLessThan(2);
    expect(text).toContain('float heldWord = heldLine * smoothstep(2.0, 4.0, 0.6 / BOOK_FINER.y * perAcross);');
    expect(text).toContain('letters = min(letters * mix(1.0, title.x / 0.3525, title.z) * mix(1.0, title.y / 0.45, title.w), 1.0);');
    // A cloth binding: one rule near its head and one near its foot, and its title stamped where it has no panel.
    expect(text).toContain('float stamp = ruled * step(abs(abs(up - 0.5) - 0.43), 0.5 * BOOK_FINER.z);');
    expect(text).toContain('stamp = max(stamp, title.z * title.x * mix(1.0, title.y, title.w));');
    expect(text).toContain('albedo = mix(albedo, uGiltCol, uGilt.z * stamp) * was / max(was + uGilt.z * ruled * 2.0 * BOOK_FINER.z * (gilt - was), 0.000001);');
  });

  it('the bookcases: it is off by its word, and the text then reads nothing of it', () => {
    const word = set.bookcase.spine.finer as { on: boolean };
    word.on = false;
    try {
      for (const m of materials(buildLivingRoom(plan))) {
        expect(m.defines?.BOOK_FINER).toBe('vec4(1.0000, 1.0000, 0.0000, 0.0000)');
        expect(m.defines?.BOOK_TOOL).toBe('vec3(1.0000, 0.0000, 0.0000)');
      }
    } finally {
      word.on = true;
    }
    expect(text).toContain('if (BOOK_FINER.z > 0.0 && leather > 0.5 && fract(k1 * 5.3 + k2 * 9.1) < BOOK_FINER.w) {');
    expect(text).toContain('if (BOOK_FINER.z > 0.0) {');
    expect(text).toContain('if (BOOK_FINER.z > 0.0 && leather < 0.5 && fract(k1 * 5.3 + k2 * 9.1) < BOOK_FINER.w) {');
  });

  it('the rug: the knot is the size the thing has, the figures keep their size, and the colour is by yarn', () => {
    const rug = set.rug;
    // About 3 mm, a whole number of knots to a span, an odd number to a field cell, a whole number to a step.
    expect(rug.knot).toBeGreaterThan(0.002);
    expect(rug.knot).toBeLessThan(0.004);
    expect(rug.yarn).toEqual(YARN);
    expect(rug.span / rug.knot / rug.yarn.step).toBeCloseTo(35, 6);
    expect(rug.cell / rug.yarn.step).toBe(9);
    expect(rug.knot * rug.yarn.step).toBeCloseTo(0.008, 9);
    for (const m of materials(buildLivingRoom(plan))) {
      expect(m.defines?.RUG_YARN).toBe(`vec4(${YARN.step.toFixed(4)}, ${YARN.knot.toFixed(4)}, ${YARN.fill.toFixed(4)}, ${YARN.weave.toFixed(4)})`);
      expect(m.defines?.RUG_ROWS).toBe(`vec2(${YARN.rows[0]!.toFixed(4)}, ${YARN.rows[1]!.toFixed(4)})`);
      expect(m.defines?.RUG_STREAK).toBe(`vec3(${YARN.streak[0]!.toFixed(4)}, ${YARN.streak[1]!.toFixed(4)}, ${YARN.streak[2]!.toFixed(4)})`);
      expect(m.defines?.RUG_WEAR).toBe(`vec2(${YARN.wear[0]!.toFixed(4)}, ${YARN.wear[1]!.toFixed(4)})`);
      expect(m.defines?.RUG_LIE).toBe(`vec2(${YARN.lie[0]!.toFixed(4)}, ${YARN.lie[1]!.toFixed(4)})`);
    }
    expect(text).not.toMatch(/uniform\s+\w+\s+(?:\w+,\s*)*(RUG_YARN|RUG_ROWS|RUG_STREAK|RUG_WEAR|RUG_LIE)\b/);
    // The figures are laid out in steps of so many knots; a knot differs from the next by a small share, and by none where it is not seen.
    expect(YARN.knot).toBeLessThanOrEqual(0.25);
    expect(text).toContain('float bk = RUG_YARN.x * uRugSize.w;');
    expect(text).toContain('float cellK = uRugFigure.y / RUG_YARN.x;');
    expect(text).toContain('float seenK = min(knots.x, knots.y);');
    expect(text).toContain('float shake = clamp(mix(smoothstep(0.2, 0.8, vnoise(vec2(k.x * RUG_ROWS.x, k.y * RUG_ROWS.y) + 0.37)), mix(0.5, h21(kf + 0.37), seenK), RUG_YARN.y)');
    // A streak is drawn by its own width on the screen: none at two picture points or less, whole at four.
    expect(text).toContain('vec2 streaks = clamp(0.5 / (RUG_STREAK.xy * max(fwidth(vUv), vec2(0.00001))) - 1.0, 0.0, 1.0);');
    // Where a knot is not seen, the pale knots' share is laid evenly.
    expect(text).toContain('else field = mix(field, uRugCream * 0.6, mix(0.03, step(h21(kf + 31.7), 0.03), seenK));');
    // No tone of the rug is one knot's own number alone.
    expect(text).not.toMatch(/h21\(kn \+ (0\.37|5\.5|9\.9|31\.7)\)/);
    expect(text).toContain('float hb = spot > 0.8 ? 0.8 + 0.2 * h21(floor(vec2(au, av) / RUG_YARN.z) + 17.0 * idB + 3.7) : 0.8 * fill;');
    // The pile takes its light in broad soft areas.
    expect(text).toContain('albedo = col * worn * (1.0 + RUG_YARN.w * (weave - 1.0)) * (1.0 + RUG_LIE.x * (vnoise(k * RUG_LIE.y + 21.0) + 0.5 * vnoise(k * 2.3 * RUG_LIE.y + 4.0) - 0.75));');
  });

  it('a change of level remakes no material for them: the same rule of picture points stands at High, Medium and Low', () => {
    const room = buildLivingRoom(plan);
    const all = materials(room).filter((m) => m.name !== 'room floor');
    const made = all.map((m) => m.version);
    for (const level of ['low', 'medium', 'high'] as const) {
      room.setQuality(level);
      for (const m of all) expect(m.defines?.HIDE_FINER).toBe(HIDE_WORD);
      expect(all.map((m) => m.version)).toEqual(made);
    }
  });
});
